import type { Metadata } from 'next'
import { Assistant } from 'next/font/google'
import RitualSuccess from './RitualSuccess'
import s from '../checkout.module.css'

const assistant = Assistant({ subsets: ['hebrew', 'latin'], weight: ['400', '600', '700', '800'], display: 'swap' })

export const metadata: Metadata = {
  title: 'Daily English Ritual | Free & Clear',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
  alternates: { canonical: null },
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function RitualSuccessPage({ searchParams }: Props) {
  // Cardcom adds the payment id to the address, and its capitalisation varies.
  const params = Object.entries(await searchParams)
  const id = params.find(([k]) => ['lowprofilecode', 'lowprofileid'].includes(k.toLowerCase()))?.[1]
  return (
    <main className={`${s.main} ${assistant.className}`} lang="he" dir="rtl">
      <p className={s.brand} lang="en" dir="ltr">Free &amp; Clear</p>
      <p className={s.title} lang="en" dir="ltr">Daily English Ritual</p>
      <RitualSuccess id={typeof id === 'string' ? id : ''} />
    </main>
  )
}
