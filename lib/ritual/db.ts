import { ISRAEL, lessonClock } from './clock'
import type { DayResult, DoneResult } from './types'

// Daily English Ritual: server-only access to the ritual_* functions in Supabase.
// The database decides what is open: a future lesson never leaves it.
// Requires env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Never expose the key client-side.

// Supabase's new keys (sb_secret_...) go only in "apikey". The old ones (eyJ...) are
// being retired in early 2027 and also need the Authorization header.
export const authHeaders = (key: string): Record<string, string> =>
  key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key }

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('ritual: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set')
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ...authHeaders(key), 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`ritual: ${fn} failed with ${res.status}`)
  // Functions that return nothing (ritual_email_sent) answer with an empty body.
  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}

// A new lesson opens at 00:01 Israel time, for everyone, wherever they are.
// The product is the buyer's forever: after 2027 the clock stays on December 31, so all
// 365 days remain open (the database would otherwise answer "ended").
const LAST_MOMENT = Date.parse('2027-12-31T12:00:00Z')
const clock = () => ({ p_tz: ISRAEL, p_now: new Date(Math.min(lessonClock().getTime(), LAST_MOMENT)).toISOString() })

// Local design preview only (next dev). Never active on the live site.
const isPreview = (token: string) => process.env.NODE_ENV === 'development' && token.startsWith('preview')

export async function getDay(token: string, date: string | null): Promise<DayResult> {
  if (isPreview(token)) return (await import('./preview')).getDay(token, date)
  return rpc<DayResult>('ritual_get_day', { p_token: token, p_date: date, ...clock() })
}

export async function setDone(token: string, date: string, done: boolean): Promise<DoneResult> {
  if (isPreview(token)) return (await import('./preview')).setDone(date, done)
  return rpc<DoneResult>('ritual_set_done', { p_token: token, p_date: date, p_done: done, ...clock() })
}
