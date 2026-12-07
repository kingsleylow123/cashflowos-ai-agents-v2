begin;
create schema if not exists cashflowos;
set local search_path to cashflowos, public;
grant usage on schema cashflowos to service_role;
-- ============================================================
-- CASHFLOWOS AI AGENTS — your Money Robot's database.
-- Paste this WHOLE block into the Supabase SQL Editor (your own free project)
-- and click Run once. Safe to re-run: it never duplicates or deletes your rows
-- (create-if-not-exists · add-column-if-not-exists · seeds guarded by NOT EXISTS).
-- ============================================================

-- ------------------------------------------------------------
-- 1) records — the business spine. One row = one thing you track.
--    Categories: cash_in | cash_out | lead | customer | content | task | doc
-- ------------------------------------------------------------
create table if not exists records (
  id          bigint generated always as identity primary key,
  title       text        not null,
  status      text        not null default 'open',   -- free text; leads use the funnel stages
  amount      numeric     default 0,                 -- RM value if money-related, else 0
  category    text,                                  -- cash_in | cash_out | lead | customer | content | task | doc
  due_date    date,
  notes       text,
  meta        jsonb       not null default '{}'::jsonb, -- extra per-tab fields (platform, format, views, next...)
  created_at  timestamptz not null default now()
);
alter table records add column if not exists meta jsonb not null default '{}'::jsonb;

-- ------------------------------------------------------------
-- 2) agent_actions — the proposals/approvals table. THE HITL HEART.
--    A robot's wish is written here ONCE, a human (or the autopilot dial) decides,
--    then it's claimed + executed exactly once. Never fold this into records.
-- ------------------------------------------------------------
create table if not exists agent_actions (
  id                bigint generated always as identity primary key,
  agent_key         text        not null,
  idempotency_key   text        not null unique,      -- dedupe: one wish per event
  payload           jsonb       not null,             -- written once, immutable
  status            text        not null default 'proposed',
                    -- proposed | approved | rejected | expired | executing | executed | failed
  proposed_at       timestamptz not null default now(),
  expires_at        timestamptz not null default (now() + interval '24 hours'),
  decided_at        timestamptz,
  executed_at       timestamptz,
  approver_chat_id  bigint,                            -- null = decided by the robot (autopilot)
  result            jsonb,
  error             text,
  notify_chat_id    bigint,                            -- captured from sendWithButtons()...
  notify_message_id bigint                             -- ...so the in-app approve path can strip the buttons
);
-- add-column-if-not-exists guards, in case an older version of this file ran first
alter table agent_actions add column if not exists notify_chat_id    bigint;
alter table agent_actions add column if not exists notify_message_id bigint;
alter table agent_actions add column if not exists result            jsonb;
alter table agent_actions add column if not exists error             text;

-- ------------------------------------------------------------
-- 3) agent_runs — one row per agent invocation. Feeds the Activity view.
-- ------------------------------------------------------------
create table if not exists agent_runs (
  id          bigint generated always as identity primary key,
  agent_key   text        not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  outcome     text,                                    -- ok | escalated | failed | noop ...
  detail      jsonb       not null default '{}'::jsonb
);

-- ------------------------------------------------------------
-- 4) vault_files — uploaded receipts/docs. The dedupe constraint lives HERE
--    (sha256 unique), not in a jsonb expression index.
-- ------------------------------------------------------------
create table if not exists vault_files (
  id                   bigint generated always as identity primary key,
  sha256               text        not null unique,     -- same file twice = same hash = skip
  storage_path         text,
  mime                 text,
  size_bytes           bigint,
  uploaded_by_chat_id  bigint,
  record_id            bigint,                           -- links to the records row it created
  created_at           timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 5) bot_memory — the bot's short-term memory + per-chat daily counters
--    (e.g. the vision-call cost cap). Read/written by lib/bot-memory.ts.
-- ------------------------------------------------------------
create table if not exists bot_memory (
  chat_id     bigint      primary key,
  turns       jsonb       not null default '[]'::jsonb,
  counters    jsonb       not null default '{}'::jsonb,  -- {"vision:2026-07-23": 3}
  updated_at  timestamptz not null default now()
);
alter table bot_memory add column if not exists counters jsonb not null default '{}'::jsonb;

-- ------------------------------------------------------------
-- 6) tg_updates — Telegram delivery dedupe. Telegram RETRIES un-acked webhooks;
--    inserting the update_id here 'on conflict do nothing' means a retry of an
--    in-flight update is a 0-row no-op → we never double-process a photo.
-- ------------------------------------------------------------
create table if not exists tg_updates (
  update_id   bigint      primary key,
  received_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Security: server-side only. Your Next.js server uses the SERVICE_ROLE key,
-- which bypasses RLS. Enabling RLS with NO policies means anon/public gets
-- nothing — exactly what we want. Never expose these rows via a public route.
-- ------------------------------------------------------------
alter table records       enable row level security;
alter table agent_actions enable row level security;
alter table agent_runs    enable row level security;
alter table vault_files   enable row level security;
alter table bot_memory    enable row level security;
alter table tg_updates    enable row level security;

-- ------------------------------------------------------------
-- Private storage bucket for uploaded photos/PDFs. public=false → the UI can only
-- reach files through short-lived server-generated signed URLs.
-- If your Supabase blocks this insert, create a bucket named "vault" (Public =
-- OFF) in the dashboard Storage tab — 2 clicks. The app shows a calm banner if
-- the bucket is missing.
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('vault', 'vault', false)
on conflict (id) do nothing;

-- ============================================================
-- One installation, one owner's receipts group. Catch-up uses a durable page cursor.
create table if not exists receipt_source (
  id integer primary key check (id = 1),
  jid text not null,
  since_at timestamptz not null default clock_timestamp(),
  scanning_at timestamptz,
  page_before text,
  last_scan timestamptz
);
create table if not exists receipt_intake (
  message_id text primary key, sent_at timestamptz not null,
  stage text not null default 'queued' check (stage in ('queued','review','filed','dismissed','duplicate')),
  attempts integer not null default 0, retry_at timestamptz not null default now(),
  fingerprint text, merchant text, amount numeric, receipt_date date,
  seen_at timestamptz not null default now(), review_at timestamptz, decided_at timestamptz,
  reason text, record_id bigint references records(id)
);
create unique index if not exists receipt_file_once on receipt_intake (fingerprint) where fingerprint is not null;
alter table receipt_intake enable row level security;
alter table receipt_source enable row level security;
alter table records add column if not exists verified_at timestamptz;
create or replace function stamp_verified_cash() returns trigger language plpgsql as $$
begin
  if new.category = 'cash_in' and new.status = 'paid' then
    if tg_op = 'INSERT' or old.verified_at is null then new.verified_at := now(); end if;
  else new.verified_at := null;
  end if;
  return new;
end $$;
create or replace trigger cash_verified before insert or update of category,status on records
for each row execute function stamp_verified_cash();

-- ONE transaction for review decisions, the ledger row and the audit trail.
create or replace function decide_receipt(p_id text, p_decision text, p_merchant text, p_amount numeric, p_date date)
returns void language plpgsql set search_path = cashflowos, pg_temp as $$
declare r receipt_intake%rowtype; ledger_id bigint;
begin
  select * into strict r from receipt_intake where message_id=p_id for update;
  if r.stage <> 'review' then return; end if;
  if p_decision='file' then
    if nullif(trim(p_merchant),'') is null or p_amount is null or p_amount not between 0.01 and 1000000 or round(p_amount,2)<>p_amount or p_date is null then
      raise exception 'A merchant, positive MYR total and receipt date are required';
    end if;
    insert into records(title,category,status,amount,due_date,meta)
    values(left(p_merchant,120),'cash_out','filed',p_amount,p_date,
      jsonb_build_object('source','ezychat','message_id',p_id,'merchant',left(p_merchant,120),'date',p_date,'auto_filed',r.reason='Clear receipt within RM200.'))
    returning id into ledger_id;
  elsif p_decision <> 'dismiss' then raise exception 'Invalid decision'; end if;
  update receipt_intake set stage=case when ledger_id is null then 'dismissed' else 'filed' end,
    record_id=ledger_id,decided_at=clock_timestamp() where message_id=p_id;
  insert into agent_runs(agent_key,outcome,finished_at,detail)
    values('whatsapp-expense',p_decision,now(),jsonb_build_object('message_id',p_id,'record_id',ledger_id));
end $$;

create or replace function assess_receipt(p_id text,p_hash text,p_merchant text,p_amount numeric,p_date date,p_clear boolean,p_reason text)
returns void language plpgsql set search_path = cashflowos, pg_temp as $$
declare r receipt_intake%rowtype;
begin
  select * into strict r from receipt_intake where message_id=p_id for update;
  if r.stage <> 'queued' then return; end if;
  begin
    update receipt_intake set fingerprint=p_hash,merchant=p_merchant,amount=p_amount,receipt_date=p_date,
      review_at=now(),stage='review',reason=p_reason where message_id=p_id;
  exception when unique_violation then
    update receipt_intake set stage='duplicate',decided_at=now() where message_id=p_id;
    return;
  end;
  if p_clear and p_hash is not null and p_amount between 0.01 and 200 and p_date is not null and nullif(trim(p_merchant),'') is not null then
    perform decide_receipt(p_id,'file',p_merchant,p_amount,p_date);
  end if;
end $$;

-- Before 08:00 preview as of now. Later calls reproduce the 08:00 review queue.
create or replace function morning_cash_report() returns jsonb language sql stable
set search_path = cashflowos, pg_temp as $$
with period as (
 select (now() at time zone 'Asia/Kuala_Lumpur')::date as today
), bounds as (
 select today, least(now(), (today+time '08:00') at time zone 'Asia/Kuala_Lumpur') as cutoff from period
), pending as (
 select r.* from receipt_intake r,bounds b where review_at <= cutoff and (decided_at is null or decided_at > cutoff)
), followup as (
 select 'Review receipt: ' || coalesce(merchant,'unreadable photo') as note from pending order by sent_at,message_id limit 1
)
select jsonb_build_object('report_date',today,'collections_date',today-1,'as_of',cutoff,
 'verified_collections_myr',coalesce((select sum(amount) from records where category='cash_in' and status='paid'
 and verified_at >= ((today-1)::timestamp at time zone 'Asia/Kuala_Lumpur')
 and verified_at < (today::timestamp at time zone 'Asia/Kuala_Lumpur')),0),
 'receipts_awaiting_review',(select count(*) from pending),
 'first_follow_up',coalesce((select note from followup),(select title from records where category='task'
 and status='open' and due_date<=today order by due_date,id limit 1),'No follow-up needed'),
 'intake_last_checked',(select last_scan from receipt_source where id=1),
 'photos_waiting_for_processing',(select count(*) from receipt_intake where stage='queued')
) from bounds
$$;
revoke all on all functions in schema cashflowos from public, anon, authenticated;
grant execute on all functions in schema cashflowos to service_role;
grant all on all tables in schema cashflowos to service_role;
grant usage, select on all sequences in schema cashflowos to service_role;
commit;
