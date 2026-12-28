import nodemailer from 'nodemailer'
import { lessonToday } from './clock'

// The one access email a buyer gets.
// DRAFT TEXT: Sasha approves the final wording together with the sales page (step 6).

const escape = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

const mailer = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER!, pass: process.env.GMAIL_APP_PASSWORD! },
  })

export async function sendAccessEmail(o: { name: string; email: string; link: string }) {
  await mailer().sendMail({
    from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
    to: { name: o.name, address: o.email },
    subject: 'הקישור שלכם ל-Daily English Ritual',
    html: `
      <div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;max-width:520px;margin:0 auto;color:#1B3054;font-size:16px;line-height:1.8">
        <p>היי ${escape(o.name)},</p>
        <p>זה הקישור האישי שלכם. שמרו את המייל הזה.</p>
        <p style="text-align:center;margin:28px 0">
          <a href="${escape(o.link)}" style="background:#F5C842;color:#1B3054;padding:14px 32px;border-radius:12px;text-decoration:none;font-weight:bold;display:inline-block">לשיעור של היום</a>
        </p>
        <p>${lessonToday() < '2027-01-01' ? 'השיעור הראשון נפתח ב-1 בינואר 2027.<br>' : ''}שיעור חדש נפתח בכל יום ב-00:01 שעון ישראל.</p>
        <p>פתחו את הקישור בטלפון, והוסיפו משם אייקון למסך הבית ותזכורת ליומן.</p>
        <p>הקישור הזה שלכם לתמיד.</p>
        <p>שאלה? פשוט תענו למייל הזה.</p>
      </div>`,
  })
}

// A short note to Sasha about each purchase. Never includes the buyer's personal link.
export async function sendSaleNotice(o: { name: string; email: string; amount: number; isTest: boolean }) {
  await mailer().sendMail({
    from: `"Free & Clear English" <${process.env.GMAIL_USER}>`,
    to: 'sasha@freeandclearenglish.com',
    subject: `${o.isTest ? '[בדיקה] ' : ''}🎉 נמכר Daily English Ritual! ${o.name}`,
    html: `
      <div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8;color:#1B3054">
        <h3>רכישה חדשה</h3>
        <p><strong>שם:</strong> ${escape(o.name)}</p>
        <p><strong>מייל:</strong> ${escape(o.email)}</p>
        <p><strong>סכום:</strong> ${o.amount} ₪</p>
      </div>`,
  })
}
