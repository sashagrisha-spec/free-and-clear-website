import { NextResponse, type NextRequest } from 'next/server'
import { lessonUrl } from '@/lib/ritual/calendar'
import { rpc } from '@/lib/ritual/db'
import { sendFirstDayEmail } from '@/lib/ritual/first-day-email'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// The January 1, 2027 email to every buyer. Supabase Cron calls this every 2 minutes that
// morning (supabase/ritual-first-day.sql). The database decides who is next, marks them
// before the email goes out, and hands out nobody outside 09:00-12:00 Israel time that day.
const STOP_AFTER_MS = 40_000

export async function GET(req: NextRequest) {
  const secret = process.env.MEET_CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  // A test: one email, to Sasha only. No buyer is read or marked.
  const testToken = req.headers.get('x-test-token')
  if (testToken) {
    try {
      await sendFirstDayEmail({ name: 'סשה', email: 'sasha@freeandclearenglish.com', link: lessonUrl('https://www.freeandclearenglish.com', testToken) })
      return NextResponse.json({ ok: true, test: true })
    } catch (err) {
      console.error('[ritual-first-day] test email failed', err)
      return NextResponse.json({ error: 'test failed' }, { status: 500 })
    }
  }

  const started = Date.now()
  let sent = 0
  try {
    while (Date.now() - started < STOP_AFTER_MS) {
      const buyer = await rpc<{ order: string; name: string; email: string; token: string } | null>('ritual_claim_first_day', {})
      if (!buyer) break
      try {
        await sendFirstDayEmail({ ...buyer, link: lessonUrl('https://www.freeandclearenglish.com', buyer.token) })
      } catch (err) {
        // Not sent: give the place back, and let the next run (2 minutes later) continue.
        console.error('[ritual-first-day] email failed for order', buyer.order, err)
        await rpc('ritual_first_day_result', { p_order: buyer.order, p_sent: false })
        return NextResponse.json({ error: 'email failed', sent }, { status: 500 })
      }
      sent++
      await rpc('ritual_first_day_result', { p_order: buyer.order, p_sent: true })
    }
  } catch (err) {
    console.error('[ritual-first-day]', err)
    return NextResponse.json({ error: 'unavailable', sent }, { status: 500 })
  }
  return NextResponse.json({ ok: true, sent })
}
