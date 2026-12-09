import { supabase, supabaseConfigured } from '@/lib/supabase'
import { listGroups } from '@/lib/ezychat'
import { rm, RECEIPT_AGENTS } from '@/lib/records'
import ApproveButtons from '@/app/_components/ApproveButtons'
import { connectGroup, checkNow, decide } from './actions'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

// 👉 ONE Receipts tab for both channels.
//    📱 Telegram — photos sent to your bot. Over-the-line ones wait here as proposals
//       (same YES/NO as the Telegram buttons — one decision, two front doors).
//    💬 WhatsApp — photos posted in your Receipts group, read through EzyChat.
//       Unclear or over-RM200 ones wait here so you can fix merchant/amount/date.
const feedback: Record<string,string> = {
  connected:'Group connected. Send a receipt photo from the owner’s phone.',
  checked:'Receipt check finished.',decided:'Review saved.',owner:'Confirm the owner controls the sending account and group.',
  connection:'Connection failed. Check the inbox URL, token, Supabase schema and group.',
  invalid:'Check the merchant, date and positive MYR total.',
}
const myt = (iso: string) => new Date(iso).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur'})+' MYT'

type TgItem = { source:'telegram'; at:string; id:number; payload:any }
type WaItem = { source:'whatsapp'; at:string; row:any }

function tgLine(p: any): string {
  const bits: string[] = []
  if (p?.merchant) bits.push(String(p.merchant))
  if (p?.amount != null && Number(p.amount) > 0) bits.push(rm(Number(p.amount)))
  if (p?.category) bits.push(String(p.category))
  if (p?.date) bits.push(String(p.date))
  return bits.length ? bits.join(' · ') : 'Receipt photo'
}

export default async function Receipts({searchParams}:{searchParams:Promise<{q?:string,status?:string}>}) {
  const {q,status} = await searchParams
  if (!supabaseConfigured) return <><h1 className="ph">Receipts 🧾</h1><p>Connect Supabase first (see the README).</p></>

  const [source, waRows, tgRows, report] = await Promise.all([
    supabase.from('receipt_source').select('jid,last_scan').eq('id',1).maybeSingle(),
    supabase.from('receipt_intake').select('*').eq('stage','review').order('sent_at').limit(25),
    supabase.from('agent_actions').select('id,payload,proposed_at').eq('status','proposed')
      .in('agent_key',RECEIPT_AGENTS).gt('expires_at',new Date().toISOString()).order('proposed_at').limit(25),
    supabase.rpc('morning_cash_report'),
  ])
  const waReady = !source.error && !waRows.error

  let groups: Awaited<ReturnType<typeof listGroups>> = []
  let listFailed = false
  if (waReady && !source.data && q?.trim()) {
    try { groups = await listGroups(q.trim().slice(0,100)) } catch { listFailed = true }
  }

  const items: (TgItem|WaItem)[] = [
    ...(tgRows.data ?? []).map(r => ({source:'telegram' as const, at:r.proposed_at, id:r.id, payload:r.payload})),
    ...(waReady ? waRows.data ?? [] : []).map(r => ({source:'whatsapp' as const, at:r.sent_at, row:r})),
  ].sort((a,b) => Date.parse(a.at) - Date.parse(b.at))

  const telegramOn = !!process.env.TELEGRAM_BOT_TOKEN?.trim()

  return <>
    <h1 className="ph">Receipts 🧾</h1>
    <p className="cap">Snap a receipt on Telegram or WhatsApp. Small clear ones file themselves into Cash Out. Anything over your line or hard to read waits here for your YES.</p>
    {status && feedback[status] && <p role="status">{feedback[status]}</p>}

    <p className="rowlabel">Waiting for you{items.length ? ` (${items.length})` : ''}</p>
    {!items.length && <div className="empty">All clear. No receipts waiting from Telegram or WhatsApp. 🎉</div>}
    {items.map(it => it.source === 'telegram' ? (
      <div className="agent-card" key={'tg'+it.id}>
        <p className="ac-name"><span>{tgLine(it.payload)}</span><span className="pill proposed">📱 Telegram</span></p>
        <p className="ac-role">{it.payload?.note ? String(it.payload.note) + ' · ' : ''}Sent {myt(it.at)}</p>
        <div style={{ marginTop: 12 }}><ApproveButtons id={it.id} /></div>
      </div>
    ) : (
      <form key={'wa'+it.row.message_id} action={decide} className="receipt-form">
        <p className="ac-name"><span>{it.row.merchant || 'Receipt photo'}{it.row.amount ? ' · '+rm(Number(it.row.amount)) : ''}</span><span className="pill pending">💬 WhatsApp</span></p>
        <input type="hidden" name="id" value={it.row.message_id}/><p>{it.row.reason} Photo sent {myt(it.row.sent_at)}.</p>
        <label>Merchant <input name="merchant" defaultValue={it.row.merchant ?? ''} maxLength={120} required/></label>
        <label>Amount (RM) <input name="amount" type="number" step=".01" min=".01" max="1000000" defaultValue={it.row.amount ?? ''} required/></label>
        <label>Receipt date <input name="date" type="date" defaultValue={it.row.receipt_date ?? ''} required/></label>
        <div><button className="btn" name="decision" value="file">✅ Approve expense</button> <button className="btn ghost" name="decision" value="dismiss" formNoValidate>❌ Dismiss</button></div>
      </form>
    ))}

    <p className="rowlabel" style={{ marginTop: 28 }}>Your two receipt doors</p>
    <section className="agent-card">
      <p className="ac-name"><span>📱 Telegram</span><span className={`pill ${telegramOn ? 'executed' : 'open'}`}>{telegramOn ? 'on' : 'not set up'}</span></p>
      <p className="ac-role">{telegramOn ? 'Send a receipt photo to your bot. It replies right away.' : 'Optional. Add the Telegram keys in Vercel and run the webhook script (see docs/telegram-starter.md).'}</p>
    </section>
    <section className="agent-card">
      <p className="ac-name"><span>💬 WhatsApp</span><span className={`pill ${waReady && source.data ? 'executed' : 'open'}`}>{waReady && source.data ? 'on' : 'not set up'}</span></p>
      {!waReady ? <p>Database setup is incomplete. Run the V2 schema and expose the cashflowos schema in Supabase Data API settings.</p>
      : source.data ? <>
        <p className="ac-role">Connected group: {source.data.jid}</p><p className="ac-role">Last complete scan: {source.data.last_scan ? myt(source.data.last_scan) : 'Waiting for first check'}</p>
        <form action={checkNow}><button className="btn">Check receipts now</button></form></> :
        <><p className="ac-role">Use the WhatsApp account and linked devices controlled only by the owner. In the Receipts group, make the owner the sole admin and allow only admins to send messages.</p>
          <form><label>Receipts group name <input name="q" required defaultValue={q} /></label> <button className="btn">Find group</button></form>
          {listFailed && <p>Could not list chats. Check the EzyChat keys on the Connections tab.</p>}
          {q && !listFailed && !groups.length && <p>No matching groups in the inbox. Send a test message to the group and search its exact name.</p>}
          {groups.length>0 && <form action={connectGroup}><label>Select group <select name="jid">{groups.map(g=><option key={g.jid} value={g.jid}>{g.name} · {g.jid}</option>)}</select></label>
            <p><label><input type="checkbox" name="ownerOnly" required /> Only the owner can post in this group and use the linked phone account.</label></p><button className="btn">Start watching new photos</button></form>}
        </>}
    </section>

    {report.data && <>
      <p className="rowlabel" style={{ marginTop: 28 }}>8am report preview</p>
      <section className="agent-card"><p>Collections for {report.data.collections_date}: <b>RM {Number(report.data.verified_collections_myr).toFixed(2)}</b></p><p>Receipts awaiting review at cutoff: {report.data.receipts_awaiting_review}</p><p>First follow-up: {report.data.first_follow_up}</p></section>
    </>}
  </>
}
