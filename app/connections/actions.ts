'use server'
// 🔒 Don't edit — this keeps your robot safe.
// Keys never ride along in the page HTML. The Reveal/Copy buttons ask for ONE key
// at a time, and only after the passcode cookie checks out.
import { cookies } from 'next/headers'
import { validOwner } from '@/lib/owner-auth'
import { withInbox } from '@/lib/ezychat'
import { supabase } from '@/lib/supabase'

const KEYS = ['REPORT_MCP_KEY', 'OWNER_MCP_KEY', 'EZYCHAT_MCP_TOKEN'] as const
export type KeyName = typeof KEYS[number]

async function owner() {
  return validOwner((await cookies()).get('cfo_session')?.value)
}

export async function revealKey(name: KeyName): Promise<string | null> {
  if (!(await owner()) || !KEYS.includes(name)) return null
  return process.env[name]?.trim() || null
}

export async function testEzyChat(): Promise<string> {
  if (!(await owner())) return 'Sign in first.'
  try {
    const n = await withInbox(async c => (await c.listTools()).tools.length)
    return `✅ Connected to EzyChat (${n} tools available).`
  } catch {
    return '❌ Could not reach EzyChat. Check EZYCHAT_MCP_URL and EZYCHAT_MCP_TOKEN in Vercel, then redeploy.'
  }
}

export async function testReport(): Promise<string> {
  if (!(await owner())) return 'Sign in first.'
  const { data, error } = await supabase.rpc('morning_cash_report')
  if (error || !data) return '❌ Report unavailable. Run the V2 schema in Supabase.'
  return `✅ Report works. Collections ${data.collections_date}: RM ${Number(data.verified_collections_myr).toFixed(2)} · ${data.receipts_awaiting_review} receipt(s) to review.`
}
