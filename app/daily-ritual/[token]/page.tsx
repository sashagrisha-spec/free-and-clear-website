import type { Metadata } from 'next'
import { Assistant } from 'next/font/google'
import RitualScreen from './RitualScreen'

const assistant = Assistant({ subsets: ['hebrew', 'latin'], weight: ['300', '400', '600', '700', '800'], display: 'swap' })

type Props = { params: Promise<{ token: string }> }

const metadata: Metadata = {
  title: 'Daily English Ritual | Free & Clear',
  description: "Don't just think it. Say it.",
  // A personal link: keep it off Google, and never pass it on to other sites.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
  alternates: { canonical: null },
  icons: { apple: '/images/daily-ritual/icon-180.png' },
  appleWebApp: { capable: true, title: 'Daily English', statusBarStyle: 'default' },
}

// Each learner has their own manifest, because the icon must open their own link.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  return { ...metadata, manifest: `/daily-ritual/${encodeURIComponent(token)}/manifest.webmanifest` }
}

export default async function RitualPage({ params }: Props) {
  const { token } = await params
  return <RitualScreen token={token} fontClass={assistant.className} />
}
