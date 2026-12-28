// Daily English Ritual: the daily calendar reminder.
// Times carry no timezone on purpose: the reminder stays at 08:00 wherever the learner is.
// The learner can change the hour in their own calendar.

const FIRST = '2027-01-01'
const LAST = '2027-12-31'
const TITLE = 'Daily English Ritual'
const TAGLINE = "Don't just think it. Say it."

export const lessonUrl = (origin: string, token: string) => `${origin}/daily-ritual/${encodeURIComponent(token)}`

function schedule(from: string) {
  const start = from < FIRST ? FIRST : from > LAST ? LAST : from
  const day = start.replaceAll('-', '')
  // One reminder a day, up to and including December 31, 2027.
  const count = (Date.parse(LAST) - Date.parse(start)) / 86_400_000 + 1
  return { start: `${day}T080000`, end: `${day}T080500`, rule: `RRULE:FREQ=DAILY;COUNT=${count}` }
}

// Android: Google Calendar opens with everything filled in.
export function googleCalendarUrl(link: string, from: string) {
  const { start, end, rule } = schedule(from)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: TITLE,
    dates: `${start}/${end}`,
    recur: rule,
    details: `${TAGLINE}\n${link}`,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

// ICS lines may not exceed 75 bytes. All the content here is ASCII.
const fold = (line: string) => line.replace(/(.{74})(?=.)/g, '$1\r\n ')

// iPhone and computers: a calendar file.
export function reminderIcs(link: string, from: string) {
  const { start, end, rule } = schedule(from)
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Free & Clear English//Daily English Ritual//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:daily-english-ritual-2027@freeandclearenglish.com',
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    rule,
    `SUMMARY:${TITLE}`,
    `DESCRIPTION:${TAGLINE}\\n${link}`,
    `URL:${link}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${TITLE}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n')
}
