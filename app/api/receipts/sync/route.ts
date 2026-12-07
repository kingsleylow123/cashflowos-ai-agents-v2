import { syncReceipts } from '@/lib/receipt-sync'
import { bearer } from '@/lib/owner-auth'
export const maxDuration = 120
export async function POST(req: Request) {
  if (!bearer(req, process.env.CRON_SECRET)) return new Response('Unauthorised', {status:401})
  try { return Response.json(await syncReceipts()) }
  catch { return Response.json({error:'Check the EzyChat connection, receipts group and database setup.'},{status:503}) }
}
