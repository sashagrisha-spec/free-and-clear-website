'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { lessonToday } from '@/lib/ritual/clock'
import type { DayResult, DoneResult } from '@/lib/ritual/types'
import PhoneTools from './PhoneTools'
import s from './ritual.module.css'

const FIRST = '2027-01-01'
const LAST = '2027-12-31'
const TOTAL = 365

type OkDay = Extract<DayResult, { state: 'ok' }>
type Message = 'no_access' | 'not_started' | 'ended' | 'missing' | 'error'

const MESSAGES: Record<Message, string> = {
  no_access: 'הקישור הזה לא פעיל. כתבו לנו ונעזור: sasha@freeandclearenglish.com',
  not_started: 'השיעור הראשון נפתח ב-1 בינואר 2027.',
  ended: 'השנה הסתיימה. תודה שתרגלתם איתנו!',
  missing: 'השיעור הזה עוד לא כאן. נסו שוב מאוחר יותר.',
  error: 'משהו השתבש. בדקו את החיבור לאינטרנט ונסו שוב.',
}

// Dates are plain YYYY-MM-DD strings. UTC is used only for the arithmetic.
const shift = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
const dayNumber = (date: string) => (Date.parse(date) - Date.parse('2026-12-31')) / 86_400_000
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/ritual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`ritual ${res.status}`)
  return res.json()
}

export default function RitualScreen({ token, fontClass }: { token: string; fontClass: string }) {
  const [day, setDay] = useState<OkDay | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const request = useRef(0)
  const openedOn = useRef('')

  const load = useCallback(async (date: string | null) => {
    const id = ++request.current
    if (!date) openedOn.current = lessonToday()
    try {
      const result = await call<DayResult>({ token, date })
      if (id !== request.current) return // a newer tap already took over
      setNote('')
      setSaveFailed(false)
      if (result.state === 'ok') {
        setDay(result)
        setMessage(null)
      } else if (result.state === 'locked') {
        setNote('Your next lesson opens tomorrow')
      } else {
        setMessage(result.state)
      }
    } catch {
      if (id === request.current) setMessage('error')
    }
  }, [token])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch
    load(null)
    // Left open overnight: move to the new day when the learner comes back.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && openedOn.current !== lessonToday()) load(null)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  const toggleDone = async () => {
    if (!day || saving) return
    setSaving(true)
    setSaveFailed(false)
    try {
      const result = await call<DoneResult>({ token, date: day.date, done: !day.done })
      if (!result.ok) throw new Error('not saved')
      setDay(d => (d && d.date === day.date ? { ...d, done: result.done, done_count: result.done_count } : d))
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const brand = (
    <>
      <p className={s.brand}>Free &amp; Clear</p>
      <p className={s.name}>Daily English Ritual</p>
    </>
  )

  if (message) {
    return (
      <main className={`${s.main} ${fontClass}`} dir="ltr">
        <header className={s.header}>{brand}</header>
        <p className={s.message} lang="he" dir="rtl" role="status">{MESSAGES[message]}</p>
        {(message === 'error' || message === 'missing') && (
          <div className={s.footer}>
            <button className={s.done} lang="he" dir="rtl" onClick={() => load(null)}>נסו שוב</button>
          </div>
        )}
        {/* Bought before January 1: everything can already be set up */}
        {message === 'not_started' && <div className={s.footer}><PhoneTools token={token} from={FIRST} /></div>}
      </main>
    )
  }

  if (!day) {
    return (
      <main className={`${s.main} ${fontClass}`} dir="ltr" aria-busy="true">
        <header className={s.header}>{brand}</header>
      </main>
    )
  }

  const { date, today, lesson, done, done_count: count } = day
  const isToday = date === today

  return (
    <main className={`${s.main} ${fontClass}`} dir="ltr">
      <header className={s.header}>
        {brand}
        <div className={s.date}>
          {date > FIRST ? <button aria-label="Previous day" onClick={() => load(shift(date, -1))}>&#8249;</button> : <span />}
          <div>
            <p className={s.month}>{format(date, { weekday: 'long' })}, {format(date, { month: 'long' })}</p>
            <p className={s.num}>{Number(date.slice(8))}</p>
            <p className={s.count}>Day {dayNumber(date)} of {TOTAL}</p>
          </div>
          {date === LAST ? <span /> : isToday ? (
            <button aria-label="Tomorrow is locked" onClick={() => load(shift(date, 1))}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </button>
          ) : (
            <button aria-label="Next day" onClick={() => load(shift(date, 1))}>&#8250;</button>
          )}
        </div>
        <p className={s.lock} role="status">{note}</p>
      </header>

      {/* The key restarts the fade-in on every new day */}
      <div key={date} className={s.fade}>
        <section className={s.section}>
          <p className={s.cat}>{lesson.category}</p>
          <h1 className={s.word}><span>{lesson.expression_en}</span></h1>
          <p className={s.he} lang="he" dir="rtl">{lesson.meaning_he}</p>
        </section>
        <section className={`${s.section} ${s.use}`}>
          <h2>Understand it</h2>
          <p>{lesson.usage_en}</p>
        </section>
        <section className={s.say}>
          <h2>Say it out loud</h2>
          <p className={s.example}>{lesson.example_en}</p>
          <p className={s.exampleHe} lang="he" dir="rtl">{lesson.example_he}</p>
        </section>
        <section className={`${s.section} ${s.yours}`}>
          <h2>Make it yours</h2>
          <p>{lesson.speaking_prompt_en}</p>
          <p className={s.starter}>{lesson.sentence_starter_en}</p>
        </section>
      </div>

      <footer className={s.footer}>
        <button className={s.done} aria-pressed={done} disabled={saving} onClick={toggleDone}>
          {done ? 'Done ✓' : isToday ? 'Done for today' : 'Mark as done'}
        </button>
        <div className={s.bar}><i style={{ width: `${(count / TOTAL) * 100}%` }} /></div>
        <p className={s.progress} role="status">
          {saveFailed ? "That didn't save. Please try again." : `${count} of ${TOTAL} lessons completed`}
        </p>
        <p className={s.tag}>Don&apos;t just think it. Say it.</p>
        <PhoneTools token={token} from={today} />
      </footer>
    </main>
  )
}
