'use client'

import { useState } from 'react'
import type { Lesson } from '@/lib/ritual/types'
import TearCalendar, { Expression, Practice } from './TearCalendar'

// The calendar on the sales page. It ends at the last sample: visitors see two days, never the month.
// `full` shows that last day alone, as the whole page looks in the product.
export default function SampleCalendar({ samples, full = false }: { samples: Lesson[]; full?: boolean }) {
  const last = samples.length - 1
  const [step, setStep] = useState(full ? last : 0)
  const lesson = samples[step]
  if (!lesson) return null

  return (
    <TearCalendar
      page={{
        position: step,
        date: lesson.date,
        body: <><Expression lesson={lesson} />{full && <Practice lesson={lesson} />}</>,
        onPrev: !full && step > 0 ? () => setStep(step - 1) : undefined,
      }}
      onNext={step < last ? () => setStep(step + 1) : undefined}
    />
  )
}
