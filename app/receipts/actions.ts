'use server'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { validOwner } from '@/lib/owner-auth'
import { withInbox, readJson, chatSchema } from '@/lib/ezychat'
import { supabase } from '@/lib/supabase'
import { syncReceipts } from '@/lib/receipt-sync'

async function owner() {
  if (!validOwner((await cookies()).get('cfo_session')?.value)) throw new Error('Sign in to Cashflow OS.')
}
function finish(status: string): never {
  revalidatePath('/receipts')
  revalidatePath('/cash-out')
  redirect('/receipts?status='+status)
}
export async function connectGroup(form: FormData) {
  await owner()
  const jid = String(form.get('jid') ?? '')
  if (form.get('ownerOnly') !== 'on') finish('owner')
  try {
    await withInbox(async client => {
      const {chat} = await readJson(client,'get_chat',{jid},z.object({chat:chatSchema}))
      if (chat.type !== 'group' || chat.jid !== jid) throw new Error('Choose a group')
      await supabase.from('receipt_source').insert({id:1,jid}).throwOnError()
    })
  } catch { finish('connection') }
  finish('connected')
}
export async function checkNow() {
  await owner()
  try { await syncReceipts() } catch { finish('connection') }
  finish('checked')
}
export async function decide(form: FormData) {
  await owner()
  const action = String(form.get('decision'))
  const date = String(form.get('date') ?? '')
  const amount = Number(form.get('amount'))
  try {
    await supabase.rpc('decide_receipt',{p_id:String(form.get('id')),p_decision:action,
      p_merchant:String(form.get('merchant') ?? ''),p_amount: amount || null,p_date:date || null}).throwOnError()
  } catch { finish('invalid') }
  finish('decided')
}
