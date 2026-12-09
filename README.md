# CashFlowOS AI Agents V2 — your Money Robot 🤖💰

> **You're not learning AI. You're hiring a robot employee.**
> It watches your business river, files your paperwork, and asks before it touches money.
> Today you hire it. Tomorrow you train it. Then it works for you forever.

Your whole business on one phone screen: a **mobile AI HQ** (dashboard + add-to-home-screen app), **two ways to send it receipts** (📱 Telegram or 💬 WhatsApp), an **8am cash report** in your team's WhatsApp group, and **AI Employees that ask before they act**.

Everyone at the **Cashflow OS 2-Day Challenge** ships this identical starter on Day 1: live dashboard, phone app, Telegram and/or WhatsApp receipts, and the morning report. On Day 2 they make it their own by turning **4 knobs** on a locked, safe skeleton.

**[Use this template](https://github.com/kingsleylow123/cashflowos-ai-agents-v2/generate)** · **[WhatsApp setup guide](docs/workshop.md)** · **[Telegram setup guide](docs/telegram-starter.md)**

---

## 🖐️ The one rule (say it with your hand — LATAR)

Every robot in here works the same 5 steps:

1. **LOOK** 👀 — it watches your stuff
2. **ASSESS** 🤔 — "something needs doing"
3. **ASK** 🙋 — it raises its hand: "Boss, can I?"
4. **ACT** ⚡ — only after your YES, and only **once**
5. **RECORD** 📝 — everything goes in the diary (the audit trail)

## 🎚️ The dial, not the leash

A good employee doesn't ask permission to staple paper. But they **must** ask before spending your money.

- 🟢 **Small + reversible → it just does it**, then tells you (file a RM45 receipt, back up a photo).
- 🟡 **Consequential → it asks first** (RM269 is over your RM200 line → 🙋 it waits in **Receipts**).
- 🔴 **Never-ever** (move money, delete records, message a customer alone). The robot can't. It's welded shut.

**The RM200 line is a DIAL you set** (`EXPENSE_APPROVAL_THRESHOLD`). New robot → dial low. Trusted robot → dial up. *You don't approve everything. You set the dial.*

---

## 🧾 Two doors for receipts, one place to approve

Pick one door or use both. Every receipt lands in the same **Receipts** tab.

| | 📱 Telegram | 💬 WhatsApp |
|---|---|---|
| **How you send** | Snap a photo to your own bot | Post a photo in your **Business Receipts** group |
| **What it needs** | A bot from `@BotFather` | An EzyChat Cloud account linked to the owner's phone |
| **How fast** | Replies right away | Checked every 5 minutes |
| **🟢 Files itself** | Clear receipt at or under your line | Clear **MYR** receipt at or under RM200 |
| **🟡 Waits for you** | Over the line or unclear → ✅/❌ in Telegram **or** in Receipts | Over RM200, unclear, or not MYR → fix merchant/amount/date in Receipts |
| **Duplicates** | Same photo twice = skipped | Same photo twice = skipped |
| **Bonus** | Jarvis answers money questions in chat | The 8am cash report goes to your team group |

The **Receipts** tab shows everything waiting from both doors in one list, tagged 📱 or 💬. Approve on Telegram or in the app. Either way it's one decision, done once.

---

## 🚀 Quickstart — the OYEN order

Four letters, in order. By **lunch on Day 1** you're through O, E and N.

### The easy way (with the Chrome extension)
Paste this into Claude, turn the Chrome extension ON, and it walks you through every click:

```
You're my hands-on setup co-pilot for CashFlowOS AI Agents V2, my "Money Robot" web app.
I've never coded. Use the Chrome extension to open pages and do the clicks WITH me,
ONE step at a time. Never type my passwords, codes or secret keys. Stop and let me do those.
Start by opening https://github.com/kingsleylow123/cashflowos-ai-agents-v2 and
helping me click "Use this template" to make my own copy. Then take me through
O (database) → E (deploy + phone app) → N (receipts: Telegram, WhatsApp or both)
→ Y (8am report), one step at a time. Ask me which receipt door I want before step N.
```

### The manual way (4 steps)

**O — Organize** (give it a memory)
1. Click **Use this template** on `github.com/kingsleylow123/cashflowos-ai-agents-v2` → make your own repo → clone it.
2. Use Node 22 or newer. `npm ci`, then `cp .env.example .env`.
3. Make a **free** Supabase project. Open the **SQL Editor**, paste all of `supabase/schema.sql`, click **Run**. Then in **Settings → Data API**, add `cashflowos` to the exposed schemas. Your ledger starts **empty**. Want demo rows so every tab has something on minute one? Also run `supabase/optional-demo.sql`.
4. In `.env`, fill `SUPABASE_URL` (Settings → Data API → Project URL, **base URL only**) and `SUPABASE_SERVICE_ROLE_KEY` (Settings → API Keys → service_role → Reveal). Make up an `APP_PASSCODE` (your app's door lock, **required**) and a long random `CRON_SECRET`.

**E — Expose** (give it a face + put it on your phone)
5. `npm run dev` → open `localhost:3000` → enter your passcode → you should see 12 tabs and the **Dashboard funnel** (Views → Leads → Appointments → Closed → Nurture) with a money row underneath.
6. Deploy on Vercel: import your repo, add **every** variable from your `.env`, deploy.
7. Open your live URL on your phone → **Add to Home Screen** (iPhone: Share → Add to Home Screen · Android: Install app). Your business is now an app with a lock on the door.

**N — Navigate** (give it a mouth + its first robot). Do 📱, 💬, or both.

📱 **Telegram**
8. `@BotFather` → `/newbot` for a token · `@userinfobot` for your numeric ID.
9. In **Vercel** add `ANTHROPIC_API_KEY` + the Telegram keys → **Redeploy** (env changes need a redeploy).
10. `npm run webhook:set -- https://YOUR-APP.vercel.app` → press **Start** in your bot → send `/help`. The **Expense agent is already ON**: send a small receipt (auto-files ✅) and one over RM200 (it asks 🙋).

💬 **WhatsApp**
8. On the owner's phone, make a group called **Business Receipts**. Make the owner the only admin and set **Send messages → Only admins**.
9. In EzyChat Cloud, link the owner's WhatsApp, then copy the MCP address and personal token into Vercel as `EZYCHAT_MCP_URL` and `EZYCHAT_MCP_TOKEN`. Add `ANTHROPIC_API_KEY` → **Redeploy**.
10. Open **Connections 🔌** → **Test EzyChat connection**. Then **Receipts 🧾** → find **Business Receipts** → **Start watching new photos**.
11. In Supabase **Cron**, add a job every 5 minutes (`*/5 * * * *`) that POSTs to `https://YOUR-APP.vercel.app/api/receipts/sync` with the header `Authorization: Bearer YOUR_CRON_SECRET`. Send a small receipt photo to the group and watch it appear in Cash Out or Receipts.

Full click-by-click steps: **[docs/workshop.md](./docs/workshop.md)** (WhatsApp) · **[docs/telegram-starter.md](./docs/telegram-starter.md)** (Telegram).

**Y — Yield** (give it an alarm clock)
12. 📱 **Telegram brief**: `vercel.json` texts you every morning (the funnel, the money, and what needs your YES).
13. 💬 **WhatsApp 8am report**: make a second group, **Internal Cash Report**, for teammates allowed to see the numbers. In Vercel, set a random `REPORT_MCP_KEY` → Redeploy. On **Connections 🔌**, copy *Your MCP server address* and the *Report key* into your EzyChat agent. Then add a scheduled task: **08:00 Asia/Kuala_Lumpur, every day**, send to **Internal Cash Report**. It posts yesterday's collections, receipts still waiting at 8am, and your first follow-up, even on quiet days.

---

## 🔌 Connections — the MCP tab

Your robot plugs into other AI tools through MCP. The **Connections** tab shows every plug in one place:

| Plug | What it does | Key |
|---|---|---|
| **Cashflow OS → EzyChat** | Reads your Business Receipts group and opens eligible photos | `EZYCHAT_MCP_TOKEN` |
| **EzyChat agent → Cashflow OS** | Calls `get_morning_cash_report` for the 8am post. Read-only. | `REPORT_MCP_KEY` |
| **Your own AI client → Cashflow OS** (optional) | Reads the report or runs `sync_owner_receipts`. Same group, sender and RM200 rules. | `OWNER_MCP_KEY` |

Keys show as `••••••••abcd` until you tap **Reveal** or **Copy**, and only after the passcode. Don't tap Reveal while screen-sharing. Give EzyChat **only** the report key. The owner key must be different, or the owner tools switch off.

---

## 🤖 Meet Jarvis — the agentic Telegram bot

If you set up 📱 Telegram, Jarvis answers ops questions **and** can take safe actions through the same approval engine that files your receipts.

Send `/help` any time for its capability card:

```
💰 Money — "cash in this week?" · "who owes me?" · "overdue invoices?"
🏞️ Pipeline — "open leads?" · "pipeline value?" · "pending vs won?"
✅ Tasks — "what's due this week?" · "add task: chase supplier Friday"
📣 Content — "what's scheduled?"
🤝 People — "who do I follow up with?"
🚨 Triage — "what needs my attention today?"
```

It **does** things through the same dial as every robot in here:
- 🟢 **Small stuff it just does**: add a task, add a lead, log a small expense. Always with an `/undo`.
- 🟡 **Money stuff it proposes**: log cash in, mark an invoice paid, move a lead's stage, an expense over your line. You tap ✅ Approve before anything writes.
- 🔴 **It never messages your customers.** Ask it to draft a follow-up and it hands you copy-paste text. There's no send button in its hands.

Every question, action and zone, with example answers, is in the facilitator script **[`docs/bot-playbook.md`](./docs/bot-playbook.md)**.

---

## 📥 Feed it YOUR business

Day 1 you start empty (or with the optional demo rows). Then you drop in your own 10–20 rows.

**In Claude Code, just say:**
```
Here are my real business numbers [paste rows / drop your CSV]. Import them into my
Supabase records table using scripts/import.mjs. Show me what you'll import first,
and tell me in plain words anything you skipped.
```

**Or run it yourself:**
```bash
npm run import -- docs/sample-import.csv     # try the built-in sample first
npm run import -- my-numbers.csv             # then your own file
```

Model your file on **[`docs/sample-import.csv`](./docs/sample-import.csv)**: columns `title, category, amount, status, due_date, notes` (plus optional `customer, platform, format, views, potential, next`). The script forgives everyday words (`income` → `cash_in`, `expense` → `cash_out`), reads `RM 1,200` and `15/08/2026`, and **tells you in plain English why it skipped any bad row**. Nothing is ever deleted.

**Add a whole new tab** with the copy-paste prompt in **[`docs/add-a-tab-prompt.md`](./docs/add-a-tab-prompt.md)**. It updates both the desktop sidebar and the mobile bottom nav.

---

## 🎛️ Build your OWN AI Employee — the 4 knobs

Every robot is the same machine with four knobs. The dangerous parts are welded shut, so you only ever change these:

| Knob | Question | Where |
|---|---|---|
| **WHEN** | does it wake up? | `definition.ts` 👉 |
| **WHAT** | does it look at? | `definition.ts` 👉 |
| **WHAT** | does it suggest? | `prompt.ts` 👉 |
| **WHEN** | must it ask you? | `definition.ts` 👉 |

Copy the skeleton and turn the knobs with one prompt (verbatim from `agents/_template/README.md`):

```
Copy agents/_template into agents/<my-agent-name>, fill it from my my-agent.md —
change ONLY the four 👉 knobs — and add my agent's one line to agents/registry.ts.
Show me the diff before applying.
```

Pick a starting point from **`agents/gallery/`**: 7 filled examples across Finance, Sales, Marketing, HR, Insurance and Real Estate. Every one of them **drafts** the message for you to send. None of them send on their own.

---

## 🔒 Safety, in one line

**AI proposes. You approve. Code executes exactly once and writes it down.**

The rails that keep it safe (see `docs/security-checklist.md`):
- **Golden Rule in code**: 🔴 actions (move money, delete, message customers) don't exist in any executor. Not even with approval.
- **One YES = one action**: double-tap Approve, on Telegram or in the app, and the second tap says "already handled". Each WhatsApp receipt is filed once, with its photo fingerprint.
- **WhatsApp guardrails**: only photos sent from the owner's own phone, in the one connected group, count. Totals must be in MYR (no conversion). Receipt spend never counts as cash collected.
- **Locked doors**: passcode required (signed cookie), Telegram allowlist, webhook secret, fail-closed cron and receipt sync, separate MCP keys, private photo bucket, service_role key kept server-only.

Files you're meant to edit are marked **👉**. Files that keep your robot safe say **🔒 don't edit** at the top.

---

## 🗂️ What's in the box

```
app/            the 12 tabs + Telegram webhook + daily cron + receipt sync + /mcp + passcode gate (proxy.ts)
lib/            the shared spine: Supabase, records, the approval engine, vision, EzyChat client, receipt sync
agents/         vault (photo→file) · expense (ships ON) · _template (your 4 knobs) · gallery (7)
scripts/        import.mjs · set-webhook.mjs · webhook-info.mjs   (all pure Node, Mac + Windows)
docs/           workshop.md (WhatsApp) · telegram-starter.md · the framework, checklists, bot playbook, sample CSV
supabase/       schema.sql (paste once, run once) · optional-demo.sql (demo rows)
tests/          npm test checks the receipt ledger and 8am report on a throwaway database
```

Run `npm test` before you push and `npm run build` for the production build. The complete build contract lives in **[BUILD-SPEC-V2.md](./BUILD-SPEC-V2.md)**.

---
© Claude Malaysia · Use this template → make it yours. Your data stays in **your** Supabase and your gitignored `.env`. This repo is code only.
