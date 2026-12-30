import nodemailer from 'nodemailer'
import { FIRST_DAY_HTML } from './first-day-html'

// The one email every buyer gets on January 1, 2027: the first sentence is open.
const SUBJECT = 'המשפט הראשון של השנה כבר כאן!'

const escape = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

export async function sendFirstDayEmail(o: { name: string; email: string; link: string }) {
  const values: Record<string, string> = { NAME: escape(o.name), LINK: escape(o.link) }
  await nodemailer
    .createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER!, pass: process.env.GMAIL_APP_PASSWORD! },
    })
    .sendMail({
      from: `"Sasha Daniel" <${process.env.GMAIL_USER}>`,
      to: { name: o.name, address: o.email },
      subject: SUBJECT,
      text: `היי ${o.name},\n\nהמשפט הראשון שלכם נפתח היום.\n\nלמשפט של היום:\n${o.link}\n\nמשהו לא מסתדר?\nפשוט תענו לי למייל הזה.\n\nבאהבה,\nסשה`,
      html: FIRST_DAY_HTML.replace(/\{\{(NAME|LINK)\}\}/g, (_, key: string) => values[key]),
    })
}
