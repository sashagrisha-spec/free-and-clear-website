'use client'

import { useCallback, useEffect, useState } from 'react'
import MetaPixel, { trackPurchase } from '@/components/MetaPixel'
import { lessonToday } from '@/lib/ritual/clock'
import s from '../checkout.module.css'

type Purchase = { value: number; eventId: string }
type State = { status: 'loading' | 'error' } | { status: 'ok'; link: string; emailed: boolean; purchase: Purchase | null }

const KEY = 'ritual_payment'

export default function RitualSuccess({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  const check = useCallback(async () => {
    try {
      const payment = id || sessionStorage.getItem(KEY) || ''
      const res = await fetch('/api/ritual-payment/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ LowProfileId: payment, browser: true }),
      })
      const data = await res.json()
      if (!res.ok || !data.link) return setState({ status: 'error' })
      // The payment id opens the personal link, so it leaves the address before the
      // Meta pixel loads. It stays in this tab only, so a refresh still works.
      sessionStorage.setItem(KEY, payment)
      window.history.replaceState(null, '', '/daily-ritual/success')
      setState({ status: 'ok', link: data.link, emailed: data.emailed, purchase: data.purchase })
    } catch {
      setState({ status: 'error' })
    }
  }, [id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch
    check()
  }, [check])

  // The pixel script loads a moment after the page, so wait for it (up to 10 seconds).
  const purchase = state.status === 'ok' ? state.purchase : null
  useEffect(() => {
    if (!purchase) return
    let tries = 0
    const timer = setInterval(() => {
      const ready = 'fbq' in window
      if (ready) trackPurchase(purchase.value, 'ILS', purchase.eventId)
      if (ready || ++tries >= 40) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [purchase])

  if (state.status === 'loading') return <p className={s.lead} role="status">מאשרים את התשלום...</p>

  if (state.status !== 'ok') {
    return (
      <div role="alert">
        <h1 className={s.lead}>לא הצלחנו לאשר את התשלום</h1>
        <button className={s.link} onClick={() => { setState({ status: 'loading' }); check() }}>לבדוק שוב</button>
        <p className={s.note}>אם חויבתם, כתבו לנו ונעזור:<br />sasha@freeandclearenglish.com</p>
      </div>
    )
  }

  return (
    <>
      {state.purchase && <MetaPixel />}
      <h1 className={s.lead}>התשלום עבר. איזה כיף!</h1>
      <a className={s.link} href={state.link}>לקישור האישי שלכם</a>
      <p className={s.note}>
        שם אפשר להוסיף אייקון לטלפון ותזכורת ליומן.
        <br />
        {state.emailed ? 'שלחנו אותו גם למייל.' : 'המייל לא נשלח. שמרו את הקישור הזה.'}
        {lessonToday() < '2027-01-01' && <><br />השיעור הראשון נפתח ב-1 בינואר 2027.</>}
      </p>
    </>
  )
}
