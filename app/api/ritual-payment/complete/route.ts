import { NextResponse, type NextRequest } from 'next/server'
import { sendPurchaseEvent } from '@/lib/meta-capi'
import { sendAccessEmail, sendSaleNotice } from '@/lib/ritual/access-email'
import { baseUrl } from '@/lib/ritual/base-url'
import { lessonUrl } from '@/lib/ritual/calendar'
import { verifyPayment } from '@/lib/ritual/cardcom'
import { rpc } from '@/lib/ritual/db'

// Called twice for most buyers: by Cardcom's server (webhook) and by the thank-you page.
// Both send only a payment id, which is checked with Cardcom. Safe to call again:
// access opens once, and the database lets only one caller send the email.

type Paid = { ok: false; reason: string } | { ok: true; first_time: boolean; is_test: boolean; token: string; name: string; email: string }

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const id = typeof body?.LowProfileId === 'string' ? body.LowProfileId.toLowerCase() : ''
  if (!/^[0-9a-f-]{36}$/.test(id)) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 })
  }

  try {
    const payment = await verifyPayment(id)
    if (!payment) return NextResponse.json({ error: 'not paid' }, { status: 402 })

    const paid = await rpc<Paid>('ritual_mark_paid', { p_order: payment.order, p_lowprofile: id, p_amount: payment.amount })
    if (!paid.ok) {
      console.error('[ritual-payment/complete] paid but not opened:', paid.reason, payment.order)
      return NextResponse.json({ error: 'not opened' }, { status: 409 })
    }

    const link = lessonUrl(baseUrl(req), paid.token)
    // A failed email never hides the link: the thank-you page shows it anyway.
    let emailed = true
    try {
      if (await rpc<boolean>('ritual_claim_email', { p_order: payment.order })) {
        await sendAccessEmail({ name: paid.name, email: paid.email, link })
        await rpc('ritual_email_sent', { p_order: payment.order })
      }
    } catch (err) {
      emailed = false
      console.error('[ritual-payment/complete] email failed for order', payment.order, err)
    }
    // Sasha hears about each purchase once. If this email fails, the buyer is not affected.
    if (paid.first_time) {
      await sendSaleNotice({ name: paid.name, email: paid.email, amount: payment.amount, isTest: paid.is_test })
        .catch(err => console.error('[ritual-payment/complete] sale notice failed for order', payment.order, err))
    }
    // Counted once in Meta. The browser sends the same event id, so it is not counted twice.
    const eventId = `ritual_${payment.order}`
    if (paid.first_time && !paid.is_test) {
      const fromBuyer = body.browser === true // the webhook's address is Cardcom's, not the buyer's
      await sendPurchaseEvent({
        email: paid.email,
        value: payment.amount,
        currency: 'ILS',
        eventId,
        eventSourceUrl: `${baseUrl(req)}/daily-ritual/success`,
        clientIp: (fromBuyer && req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()) || undefined,
        userAgent: (fromBuyer && req.headers.get('user-agent')) || undefined,
      })
    }
    const purchase = paid.is_test ? null : { value: payment.amount, eventId }
    return NextResponse.json({ link, emailed, purchase }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[ritual-payment/complete]', err)
    return NextResponse.json({ error: 'unavailable' }, { status: 500 })
  }
}
