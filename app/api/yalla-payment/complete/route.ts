import nodemailer from 'nodemailer'
import { NextRequest, NextResponse } from 'next/server'
import { sendPurchaseEvent } from '@/lib/meta-capi'
import { saveBuyer } from '@/lib/save-buyer'
import { saveBuyerSource, type Utm } from '@/lib/utm'
import { addSubscriberToList } from '@/lib/ravmesser'

// Called by the thank-you page after Cardcom redirects back. It FIRST verifies
// the payment with Cardcom: nothing is counted, emailed or stored unless a real
// payment went through. Then, best-effort: email the buyer the Drive link, email
// Sasha a heads-up (which doubles as the backup record), save the buyer to
// Supabase, and fire the server-side Meta Purchase (de-duped with the browser).

const PRODUCT_SLUG = 'yalla-lachzor-acharei'
const SMALL_TALK_SLUG = 'small-talk-bump'
const SMALL_TALK_LIST = 'רכשו קורס סמול טוק' // RavMesser list that unlocks the Schooler course
const SMALL_TALK_LIST_ID = Number(process.env.SMALL_TALK_LIST_ID) || 77532 // id of that list
const YALLA_LIST_ID = Number(process.env.YALLA_LIST_ID) || 112995 // RavMesser buyers list "רכשו יאללה, לחזור אחרי" (segmentation)
const DRIVE_LINK = 'https://drive.google.com/drive/folders/1vUQK4CzoPDkPYX87VAdUNcu5lhkl_yGj?usp=drive_link'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.GMAIL_USER!, pass: process.env.GMAIL_APP_PASSWORD! },
})

async function verifyCardcom(lowProfileCode: string) {
  const res = await fetch('https://secure.cardcom.solutions/api/v11/LowProfile/GetLpResult', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      TerminalNumber: Number(process.env.CARDCOM_TERMINAL),
      ApiName: process.env.CARDCOM_API_NAME,
      LowProfileId: lowProfileCode,
    }),
  })
  return res.json()
}

function accessEmailHtml(name: string, bump: boolean): string {
  const smallTalkNote = bump
    ? `<div style="background:#FFFBEE;border:1px dashed #F2B705;border-radius:12px;padding:16px 20px;margin:20px 0;line-height:1.8">
        <p style="margin:0 0 6px"><strong>וגם: קורס Small talk קטן עליי 🎉</strong></p>
        <p style="margin:0">הגישה לקורס תגיע אליכם במייל נפרד עם שם משתמש וסיסמה, ממש בקרוב. שווה לחכות לזה.</p>
      </div>`
    : ''
  return `
    <div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;max-width:520px;margin:0 auto;color:#2D2D2D">
      <h2 style="color:#1B3054">היי ${name}, יאללה מתחילים! 🎧</h2>
      <p style="font-size:16px">התשלום עבר, וכל 55 ההקלטות מחכות לכם כאן:</p>
      ${smallTalkNote}

      <p style="text-align:center;margin:28px 0">
        <a href="${DRIVE_LINK}"
           style="background:#1B3054;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block">
          לכל ההקלטות 👈
        </a>
      </p>

      <div style="background:#F4F4F4;border-radius:12px;padding:20px 24px;margin:20px 0;line-height:1.9">
        <p style="margin:0 0 8px"><strong>איך עובדים עם זה:</strong></p>
        <p style="margin:0">בוחרים תיקייה, מקשיבים וחוזרים אחרי בקול. חוזרים על אותה תיקייה עד שהיא מרגישה קלה, ואז עוברים לבאה.</p>
        <p style="margin:8px 0 0">10 דקות, עד שלוש פעמים בשבוע. בקצב שלכם.</p>
      </div>

      <p style="color:#6B7280;font-size:13px">שמרו את המייל הזה: הקישור נמצא כאן והוא שלכם לתמיד.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
      <p style="color:#9CA3AF;font-size:12px">Free &amp; Clear English · freeandclearenglish.com</p>
    </div>
  `
}

export async function POST(req: NextRequest) {
  const { returnValue, lowProfileCode, utm } = (await req.json()) as {
    returnValue: string
    lowProfileCode: string
    utm?: Utm | null
  }

  let amount: number | undefined
  try {
    const v = await verifyCardcom(lowProfileCode)
    if (v.ResponseCode !== 0 || v.TranzactionInfo?.ResponseCode !== 0) {
      return NextResponse.json({ error: 'התשלום לא אושר מול חברת האשראי' }, { status: 400 })
    }
    amount = v.TranzactionInfo?.Amount
  } catch (err) {
    console.error('[yalla/complete] Cardcom verify error:', err)
    return NextResponse.json({ error: 'שגיאה בתקשורת מול חברת הסליקה' }, { status: 500 })
  }

  const parts = decodeURIComponent(returnValue || '').split('|')
  if (parts.length < 4 || parts[0] !== 'YALLA') {
    return NextResponse.json({ error: 'פרמטרים שגויים' }, { status: 400 })
  }
  const [, email, name, eventId, bumpFlag] = parts
  const bump = bumpFlag === '1'
  const value = typeof amount === 'number' ? amount : 167
  const currency = 'ILS'

  // Idempotency guard. The thank-you page calls this on every load, so a buyer
  // who refreshes or re-opens it would otherwise re-trigger every side effect
  // (buyer email, Sasha's Small-talk alert, Meta event, extra Supabase rows).
  // We "claim" the transaction by inserting the main row first: the insert is
  // idempotent on (product, cardcom_lowprofile), so only the FIRST call for a
  // given Cardcom transaction gets 'inserted'. A 'duplicate' means we already
  // handled it -> return success without re-sending anything. On 'error' (DB
  // unreachable) we fall through and still serve the buyer.
  const claim = await saveBuyer({
    product: PRODUCT_SLUG,
    name,
    email,
    amount: value,
    currency,
    cardcomLowProfile: lowProfileCode,
    eventId,
  })
  if (claim === 'duplicate') {
    return NextResponse.json({ success: true, name, driveLink: DRIVE_LINK, eventId, value, currency, bump, duplicate: true })
  }

  // Where the buyer came from. Only on the first call, and never blocks the buyer.
  if (claim === 'inserted' && utm?.source && lowProfileCode) {
    await saveBuyerSource(PRODUCT_SLUG, lowProfileCode, utm)
  }

  // Fail-safe: if the purchase could NOT be recorded (DB/RLS/network), the buyer
  // is still served below, but the record is lost UNLESS we surface it. Email
  // Sasha immediately with everything needed to reconcile by hand, so a silent
  // capture failure is caught the same day instead of days later. This is the
  // alarm that would have flagged the 2026-08-02 RLS breakage on day one.
  if (claim === 'error') {
    transporter.sendMail({
      from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
      to: [process.env.GMAIL_USER, 'sasha@freeandclearenglish.com'].join(', '),
      subject: `⚠️ רכישה לא נרשמה במסד! ${name} - פעולה ידנית`,
      html: `<div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8;color:#2D2D2D">
        <h3 style="color:#B91C1C">רכישה עברה אבל לא נשמרה ב-Supabase ⚠️</h3>
        <p>הלקוח/ה קיבל/ה גישה כרגיל, אבל השורה לא נכתבה למסד הנתונים. שמרי את הפרטים ידנית ובדקי את מנגנון הקליטה:</p>
        <p><strong>שם:</strong> ${name}</p>
        <p><strong>מייל:</strong> ${email}</p>
        <p><strong>סכום:</strong> ₪${value}</p>
        <p><strong>Small talk:</strong> ${bump ? 'כן' : 'לא'}</p>
        <p><strong>Cardcom LowProfile:</strong> ${lowProfileCode}</p>
        <p><strong>event_id:</strong> ${eventId}</p>
      </div>`,
    }).catch(err => console.error('[yalla/complete] failed to send capture-failure alert:', err))
  }

  // Best-effort side effects, never block the buyer's confirmation on one failing.
  const sideEffects: Promise<unknown>[] = [
    transporter.sendMail({
      from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'יאללה, לחזור אחרי: הגישה שלכם להקלטות 🎧',
      html: accessEmailHtml(name, bump),
    }),
    // No per-purchase email: regular sales are reported by the nightly 06:00
    // summary. Sasha is emailed only when a sale needs action (Small talk, below).
  ]

  // Story sales only (utm_medium=story): a short note to Sasha, so she can log it
  // in the stories sheet. Other sales stay in the nightly summary.
  if (utm?.source && utm.medium === 'story') {
    const campaign = String(utm.campaign || '').replace(/[<>&"]/g, '')
    sideEffects.push(
      transporter.sendMail({
        from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
        to: 'sasha@freeandclearenglish.com',
        subject: `📱 יאללה נמכר מסטורי! ${campaign}`,
        html: `<div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8">
          <p>רכישה של יאללה, לחזור אחרי הגיעה מסטורי.</p>
          <p><strong>סטורי:</strong> ${campaign || 'לא צוין'}</p>
          <p><strong>סכום:</strong> ₪${value}</p>
        </div>`,
      }),
    )
  }

  // Every buyer joins the "רכשו יאללה, לחזור אחרי" RavMesser list for
  // segmentation (so Sasha can email buyers later). This list has no
  // autoresponder, so the buyer gets NO email from it; disableNotification also
  // keeps Sasha from being pinged per sale. Best-effort, never blocks.
  sideEffects.push(
    addSubscriberToList({ email, first: name, name, listId: YALLA_LIST_ID, disableNotification: true }),
  )

  // When the Small talk course was added, grant access AUTOMATICALLY: add the
  // buyer to the RavMesser list, which makes Schooler email them a username +
  // password. Only if that API call fails do we fall back to the old manual
  // alert asking Sasha to add the email by hand, so no buyer is ever left
  // without access. Either way, record the bump sale in Supabase.
  if (bump) {
    const grant = await addSubscriberToList({
      email,
      first: name,
      name,
      listId: SMALL_TALK_LIST_ID,
    })

    if (grant === 'error') {
      // Automation failed -> tell Sasha to do it by hand (the pre-automation flow).
      sideEffects.push(
        transporter.sendMail({
          from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
          to: [process.env.GMAIL_USER, 'sasha@freeandclearenglish.com'].join(', '),
          subject: `⚠️ נמכר Small talk - הוספה ידנית נדרשת! ${name}`,
          html: `<div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8;color:#2D2D2D">
            <h3 style="color:#B91C1C">רכישת Small talk - ההוספה האוטומטית נכשלה</h3>
            <p>הלקוח/ה שילם/ה, אבל לא הצלחנו להוסיף אותו/ה לרשימה ברב מסר אוטומטית. אנא הוסיפי ידנית:</p>
            <p><strong>שם:</strong> ${name}</p>
            <p><strong>מייל:</strong> ${email}</p>
            <div style="background:#FFFBEE;border:1px dashed #F2B705;border-radius:10px;padding:14px 18px;margin-top:12px">
              <strong>הפעולה שלך:</strong> הוסיפי את <strong>${email}</strong> לרשימה "${SMALL_TALK_LIST}" ברב מסר, וסקולר ישלח לה גישה אוטומטית.
            </div>
          </div>`,
        }),
      )
    } else {
      // Confirmed active on the list -> quiet heads-up, no action needed.
      sideEffects.push(
        transporter.sendMail({
          from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
          to: [process.env.GMAIL_USER, 'sasha@freeandclearenglish.com'].join(', '),
          subject: `🎓 נמכר Small talk! ${name} (גישה ניתנה אוטומטית)`,
          html: `<div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8;color:#2D2D2D">
            <h3 style="color:#1B3054">רכישת קורס Small talk 🎉</h3>
            <p><strong>שם:</strong> ${name}</p>
            <p><strong>מייל:</strong> ${email}</p>
            <p style="color:#059669"><strong>הגישה ניתנה אוטומטית ואומתה מול רב מסר.</strong> לא צריך לעשות כלום - סקולר שולח שם משתמש וסיסמה.</p>
          </div>`,
        }),
      )
    }

    sideEffects.push(
      saveBuyer({
        product: SMALL_TALK_SLUG,
        name,
        email,
        currency,
        cardcomLowProfile: lowProfileCode,
        eventId,
      }),
    )
  }

  await Promise.allSettled(sideEffects)

  // Count the purchase in Meta (server-side, de-duped with the browser pixel).
  await sendPurchaseEvent({
    email,
    value,
    currency,
    eventId,
    eventSourceUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/${PRODUCT_SLUG}/success`,
    clientIp: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined,
    userAgent: req.headers.get('user-agent') || undefined,
  })

  return NextResponse.json({ success: true, name, driveLink: DRIVE_LINK, eventId, value, currency, bump })
}
