import type { NextRequest } from 'next/server'

// Same rule as the other checkouts: a local checkout returns to the local server,
// a Vercel preview returns to itself, and production uses the live domain.
export function baseUrl(req: NextRequest): string {
  const origin = req.nextUrl.origin
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin
  return (
    // The saved value ends with a hidden line break, and Cardcom refuses a webhook address with one.
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
    (process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`) ||
    (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
    origin
  )
}
