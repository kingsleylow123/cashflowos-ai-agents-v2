import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { syncReceipts } from '@/lib/receipt-sync'
import { bearer } from '@/lib/owner-auth'
import { supabase } from '@/lib/supabase'

export async function POST(req: Request) {
  const owner = bearer(req, process.env.OWNER_MCP_KEY) && process.env.OWNER_MCP_KEY?.trim() !== process.env.REPORT_MCP_KEY?.trim()
  if (!owner && !bearer(req, process.env.REPORT_MCP_KEY)) return new Response('Unauthorised', { status: 401 })
  const server = new McpServer({ name: 'cashflow-os', version: '2.0.0' })
  server.registerTool('get_morning_cash_report', {
    title: 'Morning cash report',
    description: 'Internal team report for the Kuala Lumpur business day. Values are MYR.',
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async () => {
    const { data, error } = await supabase.rpc('morning_cash_report')
    if (error || !data) return { isError: true, content: [{ type: 'text', text: 'Report unavailable. Check the V2 database setup.' }] }
    return { content: [{ type: 'text', text: JSON.stringify(data) }] }
  })
  if (owner) server.registerTool('sync_owner_receipts', {
    description: 'Import eligible photos from the configured owner receipts group. Clear MYR receipts up to RM200 are filed; others go to review.',
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: true},
  }, async () => {
    try { return {content:[{type:'text',text:JSON.stringify(await syncReceipts())}]} }
    catch { return {isError:true,content:[{type:'text',text:'Sync failed. Check receipt setup.'}]} }
  })
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  try {
    await server.connect(transport)
    return await transport.handleRequest(req)
  } finally {
    await server.close()
  }
}
