// One clock for everyone: a new lesson opens at 00:01 Israel time.
export const ISRAEL = 'Asia/Jerusalem'

// One minute behind the real time, so the date changes at 00:01 and not at 00:00.
export const lessonClock = (now: Date = new Date()) => new Date(now.getTime() - 60_000)

// The date (YYYY-MM-DD) of the lesson that is open right now.
export const lessonToday = (now: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ISRAEL }).format(lessonClock(now))
