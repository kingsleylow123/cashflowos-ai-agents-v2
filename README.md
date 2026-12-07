# Cashflow OS AI Agents V2

Send a photo from the owner’s WhatsApp account to the Receipts group. Cashflow OS reads the photo and files clear MYR expenses up to RM200. Larger totals and unclear photos wait for the owner in **WhatsApp receipts**. Every day at 8am Malaysia time, the owner’s EzyChat Cloud agent posts a cash report to the internal team group, including on quiet days.

**[Use this template](https://github.com/kingsleylow123/cashflowos-ai-agents-v2/generate)** · **[Start the 60-minute workshop](docs/workshop.md)**

Every copy contains the EzyChat MCP client, an authenticated MCP server at `/mcp`, a receipt review page, and the database schema. Configure your own accounts, keys, two groups and schedules during setup. The owner’s phone must be the account linked to EzyChat.

| Connection | What it can do |
| --- | --- |
| Cashflow OS → EzyChat Cloud | Read the selected group’s messages and open eligible photos. Supabase Cron runs the intake every five minutes. |
| Internal EzyChat agent → Cashflow OS | Call `get_morning_cash_report` with the report key. The agent sends the result using EzyChat’s scheduled task. |
| Optional owner MCP client → Cashflow OS | Use a separate owner key to read the report or call `sync_owner_receipts`. Writes follow the same group, sender and RM200 rules as scheduled intake. |

The report contains yesterday’s verified collections in RM, the receipt review count at the 8am cutoff, and the first follow-up. Receipt expenses never contribute to collections.

## Local development

Use Node 22 or newer. Copy `.env.example` to `.env`, set the workshop variables, then run `npm ci`, `npm test` and `npm run dev`. Run `npm run build` for the production build. The app reads the `cashflowos` Supabase schema. A new installation starts with an empty ledger.

The original dashboard and optional Telegram Jarvis are also included. The workshop works without a Telegram bot. [Telegram setup and agent gallery](docs/telegram-starter.md)
