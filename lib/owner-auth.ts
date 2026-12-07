import { createHmac, timingSafeEqual } from 'node:crypto'

export function validOwner(token: string | undefined) {
  const passcode = process.env.APP_PASSCODE?.trim()
  if (!passcode || !token || !/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token)) return false
  const [nonce, signature] = token.split('.')
  return timingSafeEqual(Buffer.from(signature, 'hex'), createHmac('sha256', passcode).update(nonce).digest())
}
export function bearer(req: Request, key: string | undefined) {
  if (!key?.trim()) return false
  const expected = Buffer.from('Bearer ' + key.trim())
  const supplied = Buffer.from(req.headers.get('authorization') ?? '')
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}
