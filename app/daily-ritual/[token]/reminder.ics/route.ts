import type { NextRequest } from 'next/server'
import { lessonUrl, reminderIcs } from '@/lib/ritual/calendar'

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const from = req.nextUrl.searchParams.get('from') ?? ''
  if (!/^2027-\d{2}-\d{2}$/.test(from) || Number.isNaN(Date.parse(from))) {
    return new Response('bad request', { status: 400 })
  }
  return new Response(reminderIcs(lessonUrl(req.nextUrl.origin, token), from), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      // inline: iPhone shows its "add to calendar" sheet instead of saving a file
      'Content-Disposition': 'inline; filename="daily-english-ritual.ics"',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
