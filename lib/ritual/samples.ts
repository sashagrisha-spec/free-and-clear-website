import { unstable_cache } from 'next/cache'
import { authHeaders } from './db'
import type { Lesson } from './types'

// The only two real lessons shown on the sales page (Sasha: no browsing through January). The lessons stay in Supabase and
// never in the code, so they are read from there (server only) and kept for a day.

const DATES = ['2027-01-04', '2027-01-05']

const load = unstable_cache(async (): Promise<Lesson[]> => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/ritual_lessons?date=in.(${DATES})&order=date`, {
    headers: authHeaders(key),
  })
  if (!res.ok) throw new Error(`ritual: samples failed with ${res.status}`)
  return res.json()
}, ['ritual-samples', ...DATES], { revalidate: 86_400 })

// The page must keep selling even if the lessons cannot be read, so it opens without the calendar.
export async function getSamples(): Promise<Lesson[]> {
  try {
    if (process.env.NODE_ENV === 'development') return await (await import('./preview')).getLessons(DATES)
    return await load()
  } catch (err) {
    console.error(err)
    return []
  }
}
