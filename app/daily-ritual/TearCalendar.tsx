'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Lesson } from '@/lib/ritual/types'
import s from './calendar.module.css'

// The tear-off calendar. One object, shared by the product and the sales page.
// A higher position tears the old page off; a lower one puts a page back.

// onPrev belongs to the page, so a page keeps its own arrows while it falls.
export type CalendarPage = { position: number; date: string; body: ReactNode; onPrev?: () => void }

type Props = {
  page: CalendarPage
  onNext?: () => void // without it this is the last page: no arrow and no folded corner
}

// Dates are plain YYYY-MM-DD strings, so UTC keeps them as they are.
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
const dayNumber = (date: string) => (Date.parse(date) - Date.parse('2026-12-31')) / 86_400_000

function Sheet({ page, onNext, className = '' }: Props & { className?: string }) {
  return (
    <div className={`${s.sheet} ${onNext ? '' : s.last} ${className}`}>
      <p className={s.month}>{format(page.date, { month: 'long' })}</p>
      <div className={s.num}>
        {page.onPrev ? <button type="button" aria-label="Previous day" onClick={page.onPrev}>&#8249;</button> : <span />}
        <b>{Number(page.date.slice(8))}</b>
        {onNext ? <button type="button" aria-label="Next day" onClick={onNext}>&#8250;</button> : <span />}
      </div>
      <p className={s.week}>{format(page.date, { weekday: 'long' })}</p>
      <p className={s.small}>Day {dayNumber(page.date)} of 365</p>
      <div className={s.rule} />
      {page.body}
    </div>
  )
}

// The object itself: blue header, two rings and the stack of pages.
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className={s.cal} lang="en" dir="ltr">
      <div className={s.top}>
        <i className={s.ring} />
        <i className={s.ring} />
        <b>Free &amp; Clear</b>
        <span>Daily English Ritual</span>
      </div>
      <div className={s.pad}>
        <div className={s.under} />
        {children}
      </div>
    </div>
  )
}

export default function TearCalendar({ page, onNext }: Props) {
  const [shown, setShown] = useState(page)
  const [torn, setTorn] = useState<CalendarPage[]>([])
  const [back, setBack] = useState(false)

  if (page.position !== shown.position) {
    const forward = page.position > shown.position
    if (forward) setTorn(t => [...t.slice(-2), shown])
    setBack(!forward)
    setShown(page)
  }

  return (
    <Frame>
        <div aria-live="polite">
          {/* The key restarts the short "page goes back" movement */}
          <Sheet key={back ? page.position : 'sheet'} page={page} onNext={onNext} className={back ? s.back : ''} />
        </div>
        {onNext && <button type="button" className={s.curl} aria-label="Turn to the next day" onClick={onNext} />}
        {torn.map(old => (
          <div
            key={old.position}
            className={s.torn}
            aria-hidden="true"
            inert
            onAnimationEnd={e => e.target === e.currentTarget && setTorn(t => t.filter(p => p !== old))}
          >
            <Sheet page={old} onNext={() => {}} />
          </div>
        ))}
    </Frame>
  )
}

// The front of a page: the expression and its meaning.
export function Expression({ lesson }: { lesson: Pick<Lesson, 'category' | 'expression_en' | 'meaning_he'> }) {
  return (
    <div className={s.expression}>
      <p className={s.small}>{lesson.category}</p>
      <p className={s.en}>{lesson.expression_en}</p>
      <p className={s.he} lang="he" dir="rtl">{lesson.meaning_he}</p>
    </div>
  )
}

// The rest of the page: what it means, the sentence to say, and the question.
export function Practice({ lesson }: { lesson: Lesson }) {
  return (
    <>
      <div className={s.part}>
        <h3>Understand it</h3>
        <p>{lesson.usage_en}</p>
      </div>
      <div className={s.part}>
        <h3>Say it out loud</h3>
        <Underlined text={lesson.example_en} />
        <p className={s.exampleHe} lang="he" dir="rtl">{lesson.example_he}</p>
      </div>
      <div className={s.part}>
        <h3>Make it yours</h3>
        <p>{lesson.speaking_prompt_en}</p>
        <p className={s.starter}>{lesson.sentence_starter_en}</p>
      </div>
    </>
  )
}

// One hand-drawn line under the last line of the sentence, wherever it wraps.
function Underlined({ text }: { text: string }) {
  const box = useRef<HTMLParagraphElement>(null)
  const [line, setLine] = useState<CSSProperties>()

  useLayoutEffect(() => {
    const p = box.current
    if (!p) return
    const measure = () => {
      const range = document.createRange()
      range.selectNodeContents(p.firstElementChild!)
      const last = [...range.getClientRects()].at(-1)
      const outer = p.getBoundingClientRect()
      if (last) setLine({ left: last.left - outer.left - 8, top: last.bottom - outer.top - 5, width: last.width + 16 })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(p)
    document.fonts.ready.then(measure)
    return () => observer.disconnect()
  }, [text])

  return (
    <p className={s.example} ref={box}>
      <span>{text}</span>
      {line && <svg style={line} viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12C80 4 150 4 296 10" /></svg>}
    </p>
  )
}
