'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { Arrow } from './parts'
import c from './calendar.module.css'
import s from './landing.module.css'

type Props = { initialPrice: number; testKey: string; failed: boolean; children: ReactNode }

export default function RitualCheckout({ initialPrice, testKey, failed, children }: Props) {
  const [price, setPrice] = useState(initialPrice)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(failed ? 'התשלום לא עבר. אפשר לנסות שוב.' : '')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setLoading(true)
    ;(window as unknown as { fbq?: (...a: unknown[]) => void }).fbq?.('track', 'InitiateCheckout')
    try {
      const res = await fetch('/api/ritual-payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), price, test: testKey || undefined }),
      })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
        return
      }
      if (data.price) setPrice(data.price)
      setError(data.error)
    } catch {
      setError('שגיאת חיבור. נסו שוב.')
    }
    setLoading(false)
  }

  return (
    <form className={s.form} onSubmit={submit}>
      <p className={c.price} dir="ltr"><span>₪</span>{testKey ? 1 : price}</p>
      <div className={c.rule} />
      {children}
      <label>שם מלא<input name="name" autoComplete="name" required maxLength={100} /></label>
      <label>מייל<input name="email" type="email" dir="ltr" autoComplete="email" required maxLength={200} /></label>
      <p className={s.error} role="alert">{error}</p>
      <button className={s.button} disabled={loading}>
        {loading ? 'רגע...' : testKey ? 'תשלום בדיקה, ₪1' : <>אני בפנים<Arrow /></>}
      </button>
      <p className={s.fine}>תשלום מאובטח דרך קארדקום.<br />הקבלה והקישור האישי יגיעו למייל.</p>
    </form>
  )
}
