import { NextResponse, type NextRequest } from 'next/server'
import { getDay, setDone } from '@/lib/ritual/db'

// Daily English Ritual. POST { token, date? } returns one lesson.
// POST { token, date, done } marks or unmarks that day.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const { token, date, done } = body ?? {}
  const validDate = typeof date === 'string' && /^2027-\d{2}-\d{2}$/.test(date)
  if (
    typeof token !== 'string' || token.length > 100 ||
    (date != null && !validDate) ||
    (done !== undefined && (typeof done !== 'boolean' || !validDate))
  ) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 })
  }

  try {
    const result = done === undefined ? await getDay(token, date ?? null) : await setDone(token, date, done)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[ritual]', err)
    return NextResponse.json({ error: 'unavailable' }, { status: 500 })
  }
}
