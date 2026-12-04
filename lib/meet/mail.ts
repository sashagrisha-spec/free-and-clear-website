import nodemailer from 'nodemailer'
import { MEET, siteUrl } from './config'
import { englishDayLabel, israelDayLabel, israelTime } from './time'
import { signEventId } from './token'

// Same Gmail SMTP the rest of the site already sends with.
function transporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    // Own app password (created 2026-11-15), so the booking emails do not depend on the older one.
    auth: { user: process.env.GMAIL_USER, pass: process.env.MEET_GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD },
  })
}

const FROM = () => `"Sasha Daniel | Free & Clear English" <${process.env.GMAIL_USER}>`

export function manageUrl(eventId: string): string {
  return `${siteUrl()}/meet/manage?id=${encodeURIComponent(eventId)}&t=${signEventId(eventId)}`
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

function wrap(lines: string[], buttons: { href: string; label: string; primary?: boolean }[], dir: 'ltr' | 'rtl' = 'ltr'): string {
  const body = lines.map(l => `<p style="margin:0 0 10px;font-size:17px;line-height:1.6;color:#1B3054">${l}</p>`).join('')
  const btns = buttons
    .map(
      b =>
        `<a href="${b.href}" style="display:inline-block;margin:6px;padding:12px 26px;border-radius:12px;font-size:16px;font-weight:700;text-decoration:none;${
          b.primary ? 'background:#F5C842;color:#1B3054' : 'background:#ffffff;color:#1B3054;border:2px solid #1B3054'
        }">${b.label}</a>`,
    )
    .join('')
  return `<div dir="${dir}" style="font-family:Arial,Helvetica,sans-serif;text-align:center;max-width:520px;margin:0 auto;padding:24px">${body}<div style="margin-top:18px">${btns}</div></div>`
}

export type Booking = { id: string; name: string; email: string; phone: string; start: Date; meetLink?: string; tz: string }

// Guest emails are in English and show the guest's own time; Sasha's notices stay in Hebrew, in Israel time.
function when(b: Booking, tz: string = MEET.timeZone) {
  return `${israelDayLabel(b.start, tz)} בשעה ${israelTime(b.start, tz)}`
}
function guestWhen(b: Booking) {
  return `${englishDayLabel(b.start, b.tz)} at ${israelTime(b.start, b.tz)}`
}

export async function sendGuestConfirmation(b: Booking) {
  const lines = [
    `Hi ${esc(b.name)},`,
    `Our call is booked for ${guestWhen(b)}.`,
    `Google will send you a calendar invite in a separate email.`,
    `On the day of the call, you'll get a reminder in the morning and another one an hour before.`,
    `Looking forward to talking,<br>Sasha`,
  ]
  const buttons = [
    ...(b.meetLink ? [{ href: b.meetLink, label: 'Meeting link', primary: true }] : []),
    { href: manageUrl(b.id), label: 'Cancel or reschedule' },
  ]
  await transporter().sendMail({
    from: FROM(),
    to: b.email,
    subject: `Our call is booked: ${guestWhen(b)}`,
    html: wrap(lines, buttons),
  })
}

export async function sendGuestReminder(b: Booking, kind: 'morning' | 'hour') {
  const lines =
    kind === 'morning'
      ? [`Hi ${esc(b.name)},`, `Just a reminder: we have a call today at ${israelTime(b.start, b.tz)}.`, `Can't make it? You can cancel, reschedule or send me a message with the button below.`]
      : [`Hi ${esc(b.name)},`, `See you in an hour, at ${israelTime(b.start, b.tz)}.`, `Something came up? You can cancel, reschedule or send me a message with the button below.`]
  const buttons = [
    ...(b.meetLink ? [{ href: b.meetLink, label: 'Meeting link', primary: true }] : []),
    { href: manageUrl(b.id), label: "Can't make it?" },
  ]
  await transporter().sendMail({
    from: FROM(),
    to: b.email,
    subject: kind === 'morning' ? `Reminder: our call today at ${israelTime(b.start, b.tz)}` : `In one hour: our call at ${israelTime(b.start, b.tz)}`,
    html: wrap(lines, buttons),
  })
}

// Notices to Sasha. Plain and short, so they read well on the phone.
export async function notifySasha(kind: 'booked' | 'cancelled' | 'moved' | 'message', b: Booking, extra = '') {
  const titles = {
    booked: 'שיחת היכרות חדשה נקבעה',
    cancelled: 'שיחת היכרות בוטלה',
    moved: 'שיחת היכרות הועברה',
    message: 'הודעה משיחת היכרות',
  }
  const lines = [
    `<strong>${titles[kind]}</strong>`,
    `${when(b)}`,
    `שם: ${esc(b.name)}`,
    `מייל: ${esc(b.email)}`,
    `טלפון: ${esc(b.phone)}`,
    ...(extra ? [`<br>${esc(extra).replace(/\n/g, '<br>')}`] : []),
  ]
  await transporter().sendMail({
    from: FROM(),
    to: MEET.notifyEmail,
    replyTo: b.email,
    subject: `${titles[kind]}: ${b.name}, ${when(b)}`,
    html: wrap(lines, [], 'rtl'),
  })
}
