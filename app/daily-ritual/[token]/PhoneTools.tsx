'use client'

import { useState } from 'react'
import { googleCalendarUrl, lessonUrl } from '@/lib/ritual/calendar'
import s from './ritual.module.css'

// The daily calendar reminder and the home-screen icon. No website may add an icon by
// itself: Android can show its own install window, and on iPhone the learner does it by hand.

type InstallEvent = Event & { prompt: () => Promise<void> }

// Android may offer this before the screen is ready, so it is caught as soon as the file loads.
let install: InstallEvent | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    install = e as InstallEvent
  })
}

const line = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const PICTURES = {
  dots: <svg {...line}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.5" /></svg>,
  dotsDown: <svg {...line}><path d="M12 5v.01M12 12v.01M12 19v.01" strokeWidth="3.5" /></svg>,
  share: <svg {...line}><path d="M8 10H6v11h12V10h-2M12 15V3M8.5 6.5 12 3l3.5 3.5" /></svg>,
  plus: <svg {...line}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.5v7M8.5 12h7" /></svg>,
  check: <svg {...line}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
}

type Step = [picture: keyof typeof PICTURES, text: string, hint?: string]
const ADD: Step[] = [
  ['plus', 'גללו למטה ולחצו "הוספה למסך הבית"', 'באנגלית: Add to Home Screen'],
  ['check', 'לחצו "הוספה"', 'באנגלית: Add'],
]
const IPHONE_SAFARI: Step[] = [
  ['dots', 'לחצו על שלוש הנקודות, ליד הכתובת של האתר', 'אין נקודות? דלגו לצעד הבא'],
  ['share', 'לחצו על כפתור השיתוף'],
  ...ADD,
]
const IPHONE_CHROME: Step[] = [['share', 'לחצו על כפתור השיתוף, ליד הכתובת של האתר'], ...ADD]
const ANDROID: Step[] = [['dotsDown', 'לחצו על שלוש הנקודות, ליד הכתובת של האתר'], ...ADD]

// Shown only after the first server answer, so navigator, location and matchMedia are always available.
export default function PhoneTools({ token, from }: { token: string; from: string }) {
  const [open, setOpen] = useState(false)
  const agent = navigator.userAgent
  const android = /android/i.test(agent)
  const iphone = /iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && navigator.maxTouchPoints > 1)
  // Opened from the icon: it is already there.
  const installed =
    matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

  const link = lessonUrl(location.origin, token)
  const calendar = android
    ? { href: googleCalendarUrl(link, from), target: '_blank', rel: 'noreferrer' }
    : { href: `${link}/reminder.ics?from=${from}` }

  const steps: Step[] = android ? ANDROID : !iphone ? [] : /crios/i.test(agent) ? IPHONE_CHROME : IPHONE_SAFARI

  const addIcon = async () => {
    if (!install) return setOpen(o => !o)
    const event = install
    install = null // the browser allows it once; after that the written steps are shown
    await event.prompt()
  }

  return (
    <div lang="he" dir="rtl">
      <a className={s.cal} {...calendar}>הוסיפו תזכורת ליומן</a>
      {!installed && (
        <>
          <button className={s.cal} aria-expanded={open} onClick={addIcon}>הוסיפו אייקון לטלפון</button>
          {open && (
            <div className={s.steps}>
              {steps.length > 0 ? (
                <>
                  <p>הכפתורים האלה נמצאים בדפדפן, מחוץ לדף הזה:</p>
                  <ol>
                    {steps.map(([picture, text, hint]) => (
                      <li key={text}>
                        <span className={s.picture} aria-hidden="true">{PICTURES[picture]}</span>
                        <span>{text}{hint && <small>{hint}</small>}</span>
                      </li>
                    ))}
                  </ol>
                  <p>זהו. האייקון הזה יחכה לכם במסך הבית:</p>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the exact file the phone uses */}
                  <img src="/images/daily-ritual/icon-180.png" alt="Say it." width={72} height={72} />
                </>
              ) : (
                <p>פתחו את הקישור מהמייל בטלפון, ולחצו שם על הכפתור הזה.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
