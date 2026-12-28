import { NextResponse, type NextRequest } from 'next/server'
import { baseUrl } from '@/lib/ritual/base-url'
import { createPayment } from '@/lib/ritual/cardcom'
import { rpc } from '@/lib/ritual/db'
import { ritualPrice } from '@/lib/ritual/price'

const TEST_PRICE = 1
const fail = (error: string, status: number, extra = {}) => NextResponse.json({ error, ...extra }, { status })

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!name || name.length > 100) return fail('צריך למלא שם', 400)
  if (email.length > 200 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return fail('כתובת המייל לא תקינה', 400)

  // Same guard as the other checkouts: a wrong test key is refused, never charged.
  const testKey = process.env.TEST_CHECKOUT_KEY
  const isTest = Boolean(body.test) && Boolean(testKey) && body.test === testKey
  if (body.test && !isTest) return fail('מצב בדיקה לא תקין', 400)

  // The server decides the price. If it went up while the page was open, show the
  // new price first, so nobody is charged an amount they did not see.
  const price = ritualPrice()
  if (!isTest && body.price !== price) return fail(`המחיר התעדכן ל-₪${price}. אפשר להמשיך לתשלום.`, 409, { price })
  const amount = isTest ? TEST_PRICE : price

  try {
    const order = await rpc<string>('ritual_create_order', { p_name: name, p_email: email, p_amount: amount, p_is_test: isTest })
    const payment = await createPayment({ order, name, email, amount, base: baseUrl(req) })
    // Without this link a payment could not be matched to its buyer, so no one is sent to pay.
    const saved = await rpc<boolean>('ritual_set_checkout', { p_order: order, p_lowprofile: payment.lowProfileId })
    if (!saved) throw new Error('checkout not saved')
    return NextResponse.json({ url: payment.url })
  } catch (err) {
    console.error('[ritual-payment/create]', err)
    return fail('לא הצלחנו לפתוח את דף התשלום. נסו שוב.', 500)
  }
}
