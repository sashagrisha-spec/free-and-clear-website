// The home-screen icon. The personal link is the start_url, so the icon always
// opens today's lesson with the learner's own access.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const home = `/daily-ritual/${encodeURIComponent(token)}`
  const icon = (size: number, purpose: string) => ({
    src: `/images/daily-ritual/icon-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose,
  })
  return Response.json(
    {
      id: home,
      name: 'Daily English Ritual',
      short_name: 'Daily English',
      start_url: home,
      scope: home,
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#ffffff',
      icons: [icon(192, 'any'), icon(512, 'any'), icon(512, 'maskable')],
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  )
}
