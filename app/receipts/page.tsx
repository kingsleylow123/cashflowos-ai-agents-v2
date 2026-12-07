import { supabase } from '@/lib/supabase'
import { listGroups } from '@/lib/ezychat'
import { connectGroup, checkNow, decide } from './actions'

export const dynamic = 'force-dynamic'
export const maxDuration = 120
const feedback: Record<string,string> = {
  connected:'Group connected. Send a receipt photo from the owner’s phone.',
  checked:'Receipt check finished.',decided:'Review saved.',owner:'Confirm the owner controls the sending account and group.',
  connection:'Connection failed. Check the inbox URL, token, Supabase schema and group.',
  invalid:'Check the merchant, date and positive MYR total.',
}
export default async function Receipts({searchParams}:{searchParams:Promise<{q?:string,status?:string}>}) {
  const {q,status} = await searchParams
  const [source, rows, report] = await Promise.all([
    supabase.from('receipt_source').select('jid,last_scan').eq('id',1).maybeSingle(),
    supabase.from('receipt_intake').select('*').eq('stage','review').order('sent_at').limit(25),
    supabase.rpc('morning_cash_report'),
  ])
  let groups: Awaited<ReturnType<typeof listGroups>> = []
  let listFailed = false
  if (!source.data && q?.trim()) {
    try { groups = await listGroups(q.trim().slice(0,100)) } catch { listFailed = true }
  }
  return <>
    <h1 className="ph">WhatsApp receipts</h1>
    {status && feedback[status] && <p role="status">{feedback[status]}</p>}
    {source.error || rows.error || report.error ? <p>Database setup is incomplete. Run the V2 schema and expose the cashflowos schema in Supabase Data API settings.</p> : <>
      {source.data ? <section><h2>Receipt intake</h2>
        <p>Connected group: {source.data.jid}</p><p>Last complete scan: {source.data.last_scan ? new Date(source.data.last_scan).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur'})+' MYT' : 'Waiting for first check'}</p>
        <form action={checkNow}><button className="btn">Check receipts now</button></form></section> :
        <section><h2>Connect the owner’s group</h2><p>Use the WhatsApp account and linked devices controlled only by the owner. In the Receipts group, make the owner the sole admin and allow only admins to send messages.</p>
          <form><label>Receipts group name <input name="q" required defaultValue={q} /></label> <button className="btn">Find group</button></form>
          {listFailed && <p>Could not list chats. Check EZYCHAT_MCP_URL and EZYCHAT_MCP_TOKEN.</p>}
          {q && !listFailed && !groups.length && <p>No matching groups in the inbox. Send a test message to the group and search its exact name.</p>}
          {groups.length>0 && <form action={connectGroup}><label>Select group <select name="jid">{groups.map(g=><option key={g.jid} value={g.jid}>{g.name} · {g.jid}</option>)}</select></label>
            <p><label><input type="checkbox" name="ownerOnly" required /> Only the owner can post in this group and use the linked phone account.</label></p><button className="btn">Start watching new photos</button></form>}
        </section>}
      <section><h2>Awaiting review</h2>{!rows.data?.length && <p>No receipts awaiting review.</p>}
        {(rows.data ?? []).map(r=><form key={r.message_id} action={decide} className="receipt-form">
          <input type="hidden" name="id" value={r.message_id}/><p>{r.reason} Photo sent {new Date(r.sent_at).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur'})} MYT.</p>
          <label>Merchant <input name="merchant" defaultValue={r.merchant ?? ''} maxLength={120} required/></label>
          <label>Amount (RM) <input name="amount" type="number" step=".01" min=".01" max="1000000" defaultValue={r.amount ?? ''} required/></label>
          <label>Receipt date <input name="date" type="date" defaultValue={r.receipt_date ?? ''} required/></label>
          <div><button className="btn" name="decision" value="file">Approve expense</button> <button className="btn" name="decision" value="dismiss" formNoValidate>Dismiss</button></div>
        </form>)}</section>
      <section><h2>Morning report preview</h2>{report.data && <><p>Collections for {report.data.collections_date}: <b>RM {Number(report.data.verified_collections_myr).toFixed(2)}</b></p><p>Receipts awaiting review at cutoff: {report.data.receipts_awaiting_review}</p><p>First follow-up: {report.data.first_follow_up}</p></>}</section>
    </>}
  </>
}
