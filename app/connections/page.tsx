import { headers } from 'next/headers'
import KeyField from './KeyField'
import TestButton from './TestButton'
import CopyText from './CopyText'
import { testEzyChat, testReport, type KeyName } from './actions'

export const dynamic = 'force-dynamic'

// 👉 The Connections tab: how your robot plugs into EzyChat and other AI tools (MCP).
//    Keys are set in Vercel → Settings → Environment Variables (then Redeploy).
//    This page only SHOWS them — hidden until you tap Reveal.
const env = (k: string) => process.env[k]?.trim() ?? ''
const last4 = (v: string) => v.slice(-4)

function Key({ name, label, what }: { name: KeyName; label: string; what: string }) {
  const v = env(name)
  return (
    <div style={{ marginTop: 14 }}>
      <p className="ac-name"><span>{label}</span><span className={`pill ${v ? 'executed' : 'open'}`}>{v ? 'set' : 'not set'}</span></p>
      <p className="ac-role">{what} <code>{name}</code></p>
      {v ? <KeyField name={name} last4={last4(v)} /> : <p className="ac-lastrun">Add it in Vercel → Settings → Environment Variables, then Redeploy.</p>}
    </div>
  )
}

export default async function Connections() {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'your-app.vercel.app'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  const mcpUrl = `${proto}://${host}/mcp`
  const ezyUrl = env('EZYCHAT_MCP_URL')
  const sameKey = env('REPORT_MCP_KEY') && env('REPORT_MCP_KEY') === env('OWNER_MCP_KEY')

  return (
    <>
      <h1 className="ph">Connections 🔌</h1>
      <p className="cap">How your robot talks to EzyChat and other AI tools. Keys stay hidden until you tap <b>Reveal</b>. Don't reveal them while screen-sharing.</p>

      <p className="rowlabel">💬 Cashflow OS → EzyChat (reads your WhatsApp receipts group)</p>
      <section className="agent-card">
        <p className="ac-name"><span>EzyChat MCP address</span><span className={`pill ${ezyUrl ? 'executed' : 'open'}`}>{ezyUrl ? 'set' : 'not set'}</span></p>
        <p className="ac-role">From EzyChat → AI integrations → personal token. <code>EZYCHAT_MCP_URL</code></p>
        {ezyUrl ? <CopyText text={ezyUrl} /> : null}
        <Key name="EZYCHAT_MCP_TOKEN" label="EzyChat token" what="Lets Cashflow OS read the receipts group." />
        <div style={{ marginTop: 14 }}><TestButton label="Test EzyChat connection" run={testEzyChat} /></div>
      </section>

      <p className="rowlabel" style={{ marginTop: 28 }}>🤖 EzyChat agent → Cashflow OS (your 8am cash report)</p>
      <section className="agent-card">
        <p className="ac-name"><span>Your MCP server address</span><span className="pill executed">live</span></p>
        <p className="ac-role">Paste this into EzyChat's agent (or any MCP client) as the server URL.</p>
        <CopyText text={mcpUrl} />
        <Key name="REPORT_MCP_KEY" label="Report key (give this to EzyChat)" what="Read-only. Can only fetch the morning cash report." />
        <Key name="OWNER_MCP_KEY" label="Owner key (keep for yourself)" what="Optional. Can also sync receipts. Never give it to EzyChat." />
        {sameKey && <p className="ac-lastrun">⚠️ The owner key is the same as the report key, so owner tools are switched off. Make them different.</p>}
        <div style={{ marginTop: 14 }}><TestButton label="Test the report" run={testReport} /></div>
      </section>
    </>
  )
}
