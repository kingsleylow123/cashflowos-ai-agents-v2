import 'server-only'
import { createHash } from 'node:crypto'
import type { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { z } from 'zod'
import { supabase } from './supabase'
import { withInbox, readTool, readJson } from './ezychat'
import { readImage } from './vision'

const messagesPage = z.object({
  messages: z.array(z.object({ id: z.string(), at: z.iso.datetime(), type: z.string(), from: z.string(), sender: z.string().nullable() })),
  nextBefore: z.string().nullable(),
})

// Commit the discovered IDs before moving the cursor. Replaying any page is safe.
async function discover(client: Client) {
  const { data: source } = await supabase.from('receipt_source').select('*').eq('id', 1).single().throwOnError()
  if (!source) throw new Error('Choose a receipts group first.')
  const scanAt = source.scanning_at ?? new Date().toISOString()
  const page = await readJson(client, 'get_messages', {
    jid: source.jid, limit: 100, ...(source.page_before ? {before: source.page_before} : {})
  }, messagesPage)
  const photos = page.messages.filter(m => m.type === 'image' && m.from === 'team' && m.sender === 'phone'
    && Date.parse(m.at) >= Date.parse(source.since_at))
  if (photos.length) await supabase.from('receipt_intake').upsert(photos.map(m => ({
    message_id: m.id, sent_at: m.at,
  })), {onConflict: 'message_id', ignoreDuplicates: true}).throwOnError()
  const older = page.nextBefore && page.messages.length && page.messages.every(m => Date.parse(m.at) >= Date.parse(source.since_at))
  const patch = older ? {scanning_at: scanAt, page_before: page.nextBefore} : {
    scanning_at: null, page_before: null, last_scan: scanAt,
    // Small overlap catches messages which finish syncing during the current scan.
    since_at: new Date(Math.max(Date.parse(source.since_at), Date.parse(scanAt) - 300000)).toISOString(),
  }
  let update = supabase.from('receipt_source').update(patch).eq('id', 1).eq('since_at', source.since_at)
  update = source.scanning_at ? update.eq('scanning_at', source.scanning_at) : update.is('scanning_at', null)
  update = source.page_before ? update.eq('page_before', source.page_before) : update.is('page_before', null)
  await update.throwOnError()
}

async function processPhoto(client: Client, id: string) {
  const blocks = await readTool(client, 'get_message_file', {messageId: id})
  const photo = blocks.find(b => b.type === 'image')
  const { data, mimeType } = z.object({data: z.string().min(1), mimeType: z.enum(['image/jpeg','image/png','image/webp'])}).parse(photo)
  const hash = createHash('sha256').update(Buffer.from(data, 'base64')).digest('hex')
  const receipt = await readImage(data, mimeType, true)
  const date = receipt.date && /^\d{4}-\d{2}-\d{2}$/.test(receipt.date) ? new Date(receipt.date + 'T00:00:00Z') : undefined
  const validDate = date && Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === receipt.date
  const clear = receipt.kind === 'receipt' && receipt.currency === 'MYR' && receipt.confidence === 'high'
    && !receipt.missing.length && !!validDate && !!receipt.merchant && !!receipt.amount
  await supabase.rpc('assess_receipt', {p_id: id,p_hash: hash,p_merchant: receipt.merchant ?? null,
    p_amount: receipt.currency === 'MYR' ? receipt.amount ?? null : null,p_date: validDate ? receipt.date : null,
    p_clear: clear,p_reason: clear ? (receipt.amount! > 200 ? 'Amount exceeds RM200.' : 'Clear receipt within RM200.') : 'Check the source photo and confirm merchant, date and MYR total.',
  }).throwOnError()
}

export async function syncReceipts() {
  return withInbox(async client => {
    await discover(client)
    const {data} = await supabase.from('receipt_intake').select('message_id,attempts').eq('stage','queued')
      .lte('retry_at',new Date().toISOString()).order('sent_at').limit(3).throwOnError()
    for (const item of data ?? []) {
      try {
        await processPhoto(client, item.message_id)
      } catch {
        const tries = item.attempts + 1
        const now = Date.now()
        const patch = tries >= 3 ? {stage:'review',review_at:new Date(now).toISOString(),reason:'Photo unavailable after three attempts. Check the original in WhatsApp.'}
          : {attempts:tries,retry_at:new Date(now + 60000).toISOString()}
        await supabase.from('receipt_intake').update(patch).eq('message_id',item.message_id)
          .eq('stage','queued').eq('attempts',item.attempts).throwOnError()
      }
    }
    return {checked:true, attempted:data?.length ?? 0}
  })
}
