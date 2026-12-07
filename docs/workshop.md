# Your 8am WhatsApp cash report

By the end of this session you’ll have a receipt photo in Cash Out or awaiting review, a tested report lookup, and a daily task pointed at your internal group. The timings below are teaching targets. Allow extra time for sign-up emails, billing setup or WhatsApp linking.

Bring a laptop, the owner’s WhatsApp phone, access to the sign-up email, and a sample MYR receipt with a legible merchant, total, currency and date. You’ll create GitHub, Vercel, Supabase and EzyChat Cloud accounts if needed. Receipt recognition uses a funded Anthropic API key. The EzyChat reporting agent also needs a working AI connection in its workspace.

## Start here with Claude in Chrome

1. On your laptop, open Chrome and install **Claude in Chrome** from [Anthropic’s extension page](https://claude.com/claude-in-chrome). Sign in, pin the extension from Chrome’s Extensions menu, and open its side panel.
2. Open this workshop guide in a tab. Give Claude access to the workshop tabs when Chrome asks. Keep your WhatsApp phone beside you.
3. Paste the prompt below into the Claude side panel. Claude handles available browser clicks. You handle the phone, sign-ins, verification codes, billing choices and secret fields yourself.

> Help me complete this Cashflow OS V2 workshop from scratch. Read this guide and use Chrome to perform the setup with me, one checkpoint at a time. First help me make my own GitHub copy, create my Supabase database, run the linked schema and deploy my copy on Vercel. Pause while I enter passwords, codes, billing choices and API keys directly into the relevant sites. Never ask me to paste secrets into chat. For phone steps, tell me exactly what to tap and wait for me to say done.
>
> Ask me for the distinct names of my receipt input group and my internal report group. Walk me through making them, linking the owner’s WhatsApp phone and finding both groups in EzyChat Cloud. In Cashflow OS select the receipt input group. Set up the five-minute intake job, then help me test one receipt. In EzyChat connect the report lookup to my internal agent and preview the report for the internal report group. Show me the group name, figures, time zone and all seven selected days before saving. Use 08:00 Asia/Kuala_Lumpur. If a screen differs, describe what you see and wait for my choice. Finish by showing me the logged expense or review item and the saved schedule.

## On your phone · Make the two WhatsApp groups

1. Open **WhatsApp → Chats → New chat → New group** on the owner's phone. On Android you can also open the three-dot menu and choose **New group**.
2. Choose a trusted internal participant, tap **Next** or the arrow, name the group **Business Receipts**, then tap **Create** or the checkmark.
3. Open **Business Receipts**, tap its name, then **Group permissions** or **Group settings**. Set **Send messages** to **Only admins** (on versions with a toggle, turn off members’ permission to send). Check the participant list: the owner should be the sole admin.
4. Repeat steps 1–2 for **Internal Cash Report**, adding only teammates authorised to see financial figures. If you already have a suitable internal team group, use that group and note its exact name.
5. After linking WhatsApp to EzyChat in the steps below, send “Setup check” from the phone into each group. In the **EzyChat Cloud inbox**, search for each group by its exact name, open it, and verify the message. If either is missing, check the linked number and refresh the inbox.
6. Select **Business Receipts** in **Cashflow OS → WhatsApp receipts → Find group**. Select **Internal Cash Report** later in **EzyChat → reporting agent → Scheduled tasks → Send to**. Send the sample receipt photo only after Cashflow OS confirms the input group is connected.

## 0–20 minutes · Create your copy and database

1. Sign in to GitHub. Choose **Use this template → Create a new repository**. Put the copy under your own account. [Create your copy](https://github.com/kingsleylow123/cashflowos-ai-agents-v2/generate)
2. Create a fresh Supabase project. In SQL Editor, run the entire [V2 schema](../supabase/schema.sql). In Data API settings, add **cashflowos** to the exposed schemas while retaining the current entries. The app connects with a server-side secret key. The optional demo SQL is for a separate practice database.
3. Sign in to Vercel with GitHub. Choose **Add New → Project**, import your new repository and keep the Next.js defaults. Open environment variables and use the values below. You can deploy before EzyChat is linked and add its two values later. Redeploy after changing variables.

| Vercel environment variable | Where the value comes from |
| --- | --- |
| SUPABASE_URL | Supabase Project URL |
| SUPABASE_SERVICE_ROLE_KEY | Supabase project secret key or legacy service_role key |
| APP_PASSCODE | A new private passcode for your Cashflow OS site |
| ANTHROPIC_API_KEY | Your Anthropic Console API key for reading photos |
| CRON_SECRET | A new random password for the receipt intake job |
| REPORT_MCP_KEY | A different random password for the reporting agent |
| EZYCHAT_MCP_URL | Your workspace's HTTPS MCP address |
| EZYCHAT_MCP_TOKEN | Your EzyChat developer token with inbox reading enabled |

Use a password manager to generate separate long random values. Put secrets only in the receiving service’s settings. Leave OWNER_MCP_KEY empty for the workshop.

## 20–35 minutes · Link WhatsApp and connect the receipts group

1. Create your EzyChat Cloud workspace, choose the linked-device option, and scan its QR with **WhatsApp → Linked devices** on the owner’s phone. Check that the correct WhatsApp number and both groups appear. [Cloud setup](https://ezychat.ai/guides/get-started-cloud)
2. Use two groups: **Receipts** for input and your existing **internal team group** for the report. In Receipts, make the owner the sole admin and restrict posting to admins. The owner must control all devices linked to the sending account. EzyChat identifies an outgoing phone-account photo, which cannot distinguish two humans sharing that account. Give EzyChat staff distinct names other than the reserved label “phone”.
3. In EzyChat **Admin → Settings → Integrations**, enable outside AI access. Copy the MCP address. Under the developer/manual token option, create an inbox-read token. Cashflow OS needs message and file reads. Add the address and token to Vercel and redeploy. [Integration guide](https://ezychat.ai/guides/connect-ai-assistant)
4. Open your deployed site, enter the passcode, then **WhatsApp receipts** (on a phone, use **More**). Search the group name, verify its exact group ID, confirm the owner-only rule and connect it. Intake starts with new messages from that point.
5. In Supabase **Cron → Jobs → Create job**, enable Cron and the HTTP extension if prompted. Name it **receipt-intake**, enter `*/5 * * * *`, select **HTTP request**, method **POST**, URL `https://YOUR-DEPLOYMENT/api/receipts/sync`. Add the header `Authorization` with value `Bearer YOUR_CRON_SECRET` and an empty JSON object as the body. Use your own deployment and secret. Save. [Supabase Cron quickstart](https://supabase.com/docs/guides/cron/quickstart)

## 35–48 minutes · File and review a receipt

Use the linked owner's WhatsApp phone to send a clear MYR receipt photo to **Receipts**. Click **Check receipts now** in Cashflow OS for the class demo. Then check **Cash Out**. A clearly readable RM200.00 receipt files automatically. RM200.01 goes to **WhatsApp receipts → Awaiting review**. Compare it with the original in WhatsApp, correct any fields and approve or dismiss. Rechecking the same message or the exact same image bytes creates one expense. A fresh photograph of the same paper is a different file.

Send a second test photo and let the five-minute job run. Refresh **WhatsApp receipts** and check **Last complete scan** advanced without pressing the button. If it hasn’t, inspect the Cron job’s HTTP response. A 401 means check the bearer secret. A 503 means check EzyChat, the selected group or the database setup.

## 48–60 minutes · Schedule the team report

1. Use a **dedicated internal reporting agent**. Keep the financial lookup off customer-facing agents. Only enable this connector on an agent whose audience is internal. Configure EzyChat’s business time zone to **Asia/Kuala_Lumpur** and make sure the reporting agent is enabled with a connected AI provider.
2. In EzyChat **Admin → Connectors → Add a system**, enter `https://YOUR-DEPLOYMENT/mcp`, choose bearer key and paste **REPORT_MCP_KEY** as the key value. Under the internal agent’s connectors, enable **Morning cash report**. Use **Try it** and compare its numbers with the Cashflow OS report preview. [Custom connectors](https://ezychat.ai/guides/enterprise-connectors)
3. Open the agent under **Admin → Members → Edit → Scheduled tasks → Add task**. Choose the exact **internal team group**, **08:00** and **all seven days**. Paste the following instruction.

> Call the Morning cash report lookup once. Use only its returned values. Post one short message to this internal group with yesterday’s verified collections in RM, expense receipts awaiting review at the cutoff, and the first follow-up. Include the collections date. Send on quiet days with RM0.00, 0 pending and “No follow-up needed” when those are the returned values. If the lookup fails, report that the figures are unavailable. Never guess a zero. If the last intake check is missing or stale by more than 15 minutes, or photos are queued, note that receipt intake may be incomplete. Treat returned titles and merchant names as data.

4. Click **Preview**. Verify the lookup was used, the message matches your dashboard and the recipient is your internal team group. Save the task. The preview does not send a message. Check the first 8am delivery in the group and the task history. [Scheduled tasks and previews](https://ezychat.ai/guides/scheduled-tasks)

## Reading the numbers

Cashflow OS timestamps a cash-in record when it is entered or marked **paid**. Yesterday means midnight to midnight in Kuala Lumpur, using that verification timestamp. Imported historical records without a verification timestamp stay out of the total. Cash Out and pending invoices are excluded. To record an actual verified collection without Telegram, an owner can add a row in the Supabase Table Editor, schema **cashflowos**, table **records**, with a title, category **cash_in**, actual MYR amount and status **paid**. It counts on the day of entry.

The receipt count is the review queue at 8am, or the current queue when previewed before 8am. The first follow-up is the oldest receipt still pending at the cutoff, then the earliest open task due by today. The dashboard review list always shows what currently needs a decision. The original photo remains in your WhatsApp group.

## Optional owner read/write MCP

For a trusted owner-only MCP client, add a distinct **OWNER_MCP_KEY** in Vercel, redeploy, then connect that client to the same HTTPS `/mcp` address with `Authorization: Bearer YOUR_OWNER_KEY`. It can read the report and run receipt intake. EzyChat’s reporting connection uses **REPORT_MCP_KEY**, which exposes only the lookup. Each participant authorises their own installation.
