import 'server-only'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { z } from 'zod'

export async function withInbox<T>(work: (client: Client) => Promise<T>) {
  const address = process.env.EZYCHAT_MCP_URL?.trim()
  const token = process.env.EZYCHAT_MCP_TOKEN?.trim()
  if (!address || !token) throw new Error('Configure the EzyChat address and token.')
  const url = new URL(address)
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Expected an HTTPS MCP address.')
  const client = new Client({ name: 'cashflow-os', version: '2.0.0' })
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { Authorization: 'Bearer ' + token }, redirect: 'error' },
  })
  try {
    await client.connect(transport, { timeout: 12000 })
    return await work(client)
  } finally {
    await client.close()
  }
}

export async function readTool(client: Client, name: string, args: Record<string, unknown>) {
  const result = await client.callTool({name, arguments: args}, undefined, {timeout: 20000})
  if (result.isError || !Array.isArray(result.content)) throw new Error('EzyChat could not complete ' + name)
  return result.content
}
export async function readJson<T>(client: Client, name: string, args: Record<string, unknown>, schema: z.ZodType<T>) {
  const blocks = await readTool(client, name, args)
  const content = blocks.find(b => b.type === 'text')
  if (typeof content?.text !== 'string') throw new Error('Missing EzyChat result')
  return schema.parse(JSON.parse(content.text))
}
export const chatSchema = z.object({ jid: z.string(), name: z.string().nullable(), type: z.string() })
export async function listGroups(query: string) {
  return withInbox(async client => {
    const page = await readJson(client, 'list_chats', {query, limit: 100}, z.object({chats: z.array(chatSchema)}))
    return page.chats.filter(chat => chat.type === 'group')
  })
}
