import type { Lesson } from '@/lib/ritual/types'
import { BuyLink, Swoosh } from './parts'
import SampleCalendar from './SampleCalendar'
import s from './landing.module.css'

export default function Opening({ samples }: { samples: Lesson[] }) {
  return (
    <section>
      <div className={s.inner}>
        <div className={s.text}>
          <h1>
            שנים שאתם רוצים להתחייב לתרגול אנגלית{' '}
            <span className={s.last}>
              ולא עושים את זה?
              <Swoosh />
            </span>
          </h1>
          <p>אז פיצחתי את הקוד בשבילכם.</p>
          <BuyLink>אני בפנים</BuyLink>
        </div>
        <SampleCalendar samples={samples} />
      </div>
    </section>
  )
}
