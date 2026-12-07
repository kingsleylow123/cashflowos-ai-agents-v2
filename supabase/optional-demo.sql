set search_path to cashflowos, public;
-- SEED ROWS — so EVERY tab + EVERY funnel stage shows something on minute one.
-- Guarded by "where not exists (select 1 from records)" → re-running is SAFE.
-- Day 2: clear these and import your own real data.
-- ============================================================
insert into records (title, status, amount, category, due_date, notes, meta)
select * from (values
  -- ---- Cash In (paid vs waiting; the overdue one = "who owes me") ----
  ('Payment — Acme retainer',   'paid',    5000, 'cash_in',  current_date - 3,  'Received via bank transfer',         '{}'::jsonb),
  ('Invoice #014 — Lai Holdings','waiting', 2400, 'cash_in',  current_date - 5,  'OVERDUE — chase payment',            '{"customer":"Lai Holdings"}'::jsonb),
  ('Invoice #015 — Cendana',     'waiting', 3200, 'cash_in',  current_date + 9,  'Sent, due next week',                '{"customer":"Cendana Group"}'::jsonb),
  -- ---- Cash Out (incl. an auto-filed receipt) ----
  ('Meta Ads — June',            'paid',     450, 'cash_out', current_date - 2,  'Monthly ad spend',                   '{}'::jsonb),
  ('Lunch meeting — client',     'filed',     45, 'cash_out', current_date,      'Auto-filed by the Vault 🟢',         '{"merchant":"Nasi Kandar","auto_filed":true,"category":"Meals"}'::jsonb),
  ('Software — Notion',          'paid',      38, 'cash_out', current_date - 8,  'Annual plan',                        '{"category":"Software"}'::jsonb),
  -- ---- Leads: ONE at EVERY funnel stage so the Dashboard funnel is non-empty ----
  ('Daniel Tan — Tan F&B',       'new',       4500, 'lead',   current_date + 5,  'From IG ad',                         '{"next":"qualify","potential":4500}'::jsonb),
  ('Aisha Rahman — Acme',        'contacted', 5000, 'lead',   current_date + 3,  'Warm inbound, replied',              '{"next":"book demo","potential":5000}'::jsonb),
  ('Keith Lim — Cendana',        'appointment',6000,'lead',   current_date + 2,  'Demo booked Thursday 3pm',           '{"next":"run demo","potential":6000}'::jsonb),
  ('Beta Trading',               'closed',    3200, 'lead',   null,              'Won — moving to onboarding',         '{"next":"onboard","potential":3200}'::jsonb),
  ('Mei Wong — cold',            'nurture',   2000, 'lead',   current_date + 20, 'Went quiet — long-term nurture',     '{"next":"monthly check-in","potential":2000}'::jsonb),
  -- ---- Customers ----
  ('Beta Trading',               'active',       0, 'customer', null,            'Onboarding this week',               '{"owes":0,"company":"Beta Trading","last_touch":"2026-07-20","next":"kickoff call"}'::jsonb),
  ('Caremetic Sdn Bhd',          'active',    1500, 'customer', current_date + 7,'Retainer client',                    '{"owes":1500,"company":"Caremetic Sdn Bhd","last_touch":"2026-07-18","next":"send report"}'::jsonb),
  -- ---- Content (marketing calendar; meta.views drives the funnel's Views) ----
  ('Reel: 3 ways AI saves time', 'posted',       0, 'content', current_date - 2, 'Best performer',                     '{"platform":"IG","format":"reel","views":12000}'::jsonb),
  ('Case study carousel',        'scheduled',    0, 'content', current_date + 3, 'For LinkedIn',                       '{"platform":"LinkedIn","format":"carousel","views":0}'::jsonb),
  ('Promo ad — workshop',        'draft',        0, 'content', current_date + 5, 'Paid ad creative',                   '{"platform":"IG","format":"ad","views":0}'::jsonb),
  -- ---- Tasks (one overdue → flagged) ----
  ('Follow up Keith',            'open',         0, 'task',    current_date + 2,  'Send proposal recap',                '{}'::jsonb),
  ('Send July invoices',         'open',         0, 'task',    current_date - 1,  'OVERDUE',                            '{}'::jsonb),
  -- ---- Doc ----
  ('SSM registration cert',      'filed',        0, 'doc',     null,              'Company docs',                       '{"kind":"doc"}'::jsonb),
  -- ---- Leads (more): full funnel spread, deal values RM3,000-RM15,000 ----
  ('Farah Ismail — Ismail Consulting', 'new',          4500, 'lead', current_date + 6,  'From IG DM',                           '{"customer":"Farah Ismail","next":"qualify","source":"ig"}'::jsonb),
  ('Danial Haikal — Haikal Motors',    'new',          3000, 'lead', current_date + 4,  'Referred by Aisha',                    '{"customer":"Danial Haikal","next":"send info pack","source":"referral"}'::jsonb),
  ('Farid Hassan — Hassan Logistics',  'contacted',    7500, 'lead', current_date + 8,  'Replied to follow-up, wants pricing',  '{"customer":"Farid Hassan","next":"send quote","source":"ad"}'::jsonb),
  ('Priya Nair — Nair Dental',         'appointment',  9000, 'lead', current_date + 3,  'Demo booked Tuesday 11am',             '{"customer":"Priya Nair","next":"run demo","source":"referral"}'::jsonb),
  ('Chong Wei Jian — CWJ Auto',        'appointment', 12000, 'lead', current_date + 5,  'Discovery call scheduled',             '{"customer":"Chong Wei Jian","next":"discovery call","source":"ig"}'::jsonb),
  ('Rajesh Kumar — Kumar Textiles',    'closed',      15000, 'lead', current_date - 2,  'Signed — biggest deal this month',     '{"customer":"Rajesh Kumar","next":"onboard","source":"ad"}'::jsonb),
  ('Siti Aminah — Aminah Boutique',    'nurture',      3500, 'lead', current_date + 30, 'Not ready yet, check back next month', '{"customer":"Siti Aminah","next":"monthly check-in","source":"referral"}'::jsonb),
  -- ---- Cash In (more): 2 overdue + 2 paid, so "who owes me" always has real answers ----
  ('Invoice #021 — Zul Hardware', 'pending', 1800, 'cash_in', current_date - 5,  'OVERDUE — 5 days, send reminder',  '{"customer":"Zul Hardware"}'::jsonb),
  ('Invoice #022 — Nur Trading',  'pending', 4200, 'cash_in', current_date - 12, 'OVERDUE — 12 days, call urgently', '{"customer":"Nur Trading"}'::jsonb),
  ('Invoice #023 — Sunrise Cafe', 'paid',    2600, 'cash_in', current_date - 4,  'Paid on time',                     '{"customer":"Sunrise Cafe"}'::jsonb),
  ('Invoice #024 — Bina Jaya',    'paid',    3900, 'cash_in', current_date - 10, 'Settled via bank transfer',        '{"customer":"Bina Jaya"}'::jsonb),
  -- ---- Tasks (more): today / this week / next week, so "what's due" always has all three ----
  ('Call Farah Ismail — confirm scope', 'open', 0, 'task', current_date,      'Due today',     '{"owner":"Kingsley"}'::jsonb),
  ('Prep workshop slides',              'open', 0, 'task', current_date + 3,  'Due this week', '{"owner":"Amirah"}'::jsonb),
  ('Quarterly review — Caremetic',      'open', 0, 'task', current_date + 10, 'Due next week', '{"owner":"Kingsley"}'::jsonb),
  -- ---- Content (more): posted / scheduled / draft, exact meta shape the bot reads ----
  ('Reel — client testimonial',    'posted',    0, 'content', current_date - 4, 'Posted to IG',        '{"platform":"instagram","format":"reel","views":4200}'::jsonb),
  ('TikTok — quick tip video',     'scheduled', 0, 'content', current_date + 2, 'Queued for TikTok',    '{"platform":"tiktok","format":"video"}'::jsonb),
  ('Carousel — pricing breakdown', 'draft',     0, 'content', null,             'Still drafting copy', '{"platform":"instagram","format":"carousel"}'::jsonb),
  -- ---- Customers (more): gone quiet, so "who's gone cold" always has real answers ----
  -- NOTE: last_contact is a HARDCODED ISO date string (jsonb can't do date math inline) —
  -- set ~12-20 days before a typical class/demo date of 2026-07-28. Refresh if reused later.
  ('Nurul Trading Co',  'active', 1200, 'customer', current_date + 2, 'Gone quiet — no reply in weeks',  '{"company":"Nurul Trading Co","last_contact":"2026-07-16","next":"send check-in message"}'::jsonb),
  ('Zaidi Enterprises', 'active',  800, 'customer', current_date + 5, 'No response since last invoice', '{"company":"Zaidi Enterprises","last_contact":"2026-07-08","next":"call to re-engage"}'::jsonb)
) as seed(title, status, amount, category, due_date, notes, meta)
where not exists (select 1 from records);

-- One PENDING proposal so the Approvals tab + the 🙋 count aren't empty on minute one.
-- (An expense above the RM200 threshold → the classic 🟡 "ask first" demo.)
insert into agent_actions (agent_key, idempotency_key, payload, status, expires_at)
select 'expense', 'seed-demo-proposal-001',
       '{"kind":"receipt","merchant":"Office Depot","amount":269,"date":"2026-07-22","category":"Supplies","note":"RM269 > RM200 threshold — needs your YES"}'::jsonb,
       'proposed', now() + interval '24 hours'
where not exists (select 1 from agent_actions where idempotency_key = 'seed-demo-proposal-001');
