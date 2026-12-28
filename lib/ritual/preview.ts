import { readFile } from 'fs/promises'
import path from 'path'
import type { DayResult, DoneResult, Lesson } from './types'

// Used only under `next dev`, at /daily-ritual/preview. "Today" is January 31, 2027.
// Lessons come from the file that sits outside the repo; nothing is written to Supabase.
// /daily-ritual/preview-not_started (or any other state) shows that state's message.

const TODAY = '2027-01-31'
const FILE = 'daily-ritual-lessons-2027-01.json'

// On globalThis so progress survives hot reloads.
const store = globalThis as typeof globalThis & { ritualPreviewDone?: Set<string> }
const done = (store.ritualPreviewDone ??= new Set(['01', '02', '03', '04', '05'].map(d => `2027-01-${d}`)))

export async function getLessons(dates: string[]): Promise<Lesson[]> {
  const lessons: Lesson[] = JSON.parse(await readFile(path.join(process.cwd(), '..', FILE), 'utf8'))
  return lessons.filter(l => dates.includes(l.date))
}

export async function getDay(token: string, date: string | null): Promise<DayResult> {
  const base = { today: TODAY, date: date ?? TODAY, done_count: done.size }
  const forced = token.slice('preview-'.length)
  if (forced === 'no_access' || forced === 'not_started' || forced === 'ended') return { state: forced }
  if (forced === 'missing') return { state: forced, ...base }

  if (base.date > TODAY) return { state: 'locked', ...base }
  const [lesson] = await getLessons([base.date])
  return lesson ? { state: 'ok', ...base, done: done.has(base.date), lesson } : { state: 'missing', ...base }
}

export async function setDone(date: string, value: boolean): Promise<DoneResult> {
  if (date > TODAY) return { ok: false }
  if (value) done.add(date)
  else done.delete(date)
  return { ok: true, done: value, done_count: done.size }
}
