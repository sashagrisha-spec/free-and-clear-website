import type { Metadata } from 'next'
import MetaPixel from '@/components/MetaPixel'
import { LAUNCH_PRICE, REGULAR_PRICE, isLaunch, ritualPrice } from '@/lib/ritual/price'
import { lessonToday } from '@/lib/ritual/clock'
import { getSamples } from '@/lib/ritual/samples'
import { assistant, serif } from './fonts'
import Opening from './Opening'
import RitualCheckout from './RitualCheckout'
import SampleCalendar from './SampleCalendar'
import { Frame } from './TearCalendar'
import { BuyLink, Swoosh } from './parts'
import c from './calendar.module.css'
import s from './landing.module.css'

// The price changes by date, so this page is never served from a cache.
export const dynamic = 'force-dynamic'

const TITLE = 'Daily English Ritual | משפט באנגלית כל יום, כל השנה'
const DESCRIPTION = 'פגישה של 3 דקות ביום עם עצמכם, באנגלית. 365 ביטויים שימושיים לחיים, תשלום חד פעמי.'
const URL = 'https://www.freeandclearenglish.com/daily-ritual'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // Hidden until launch. Remove this line when Sasha says it is live.
  robots: { index: false, follow: false },
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: 'Free & Clear English', locale: 'he_IL', type: 'website' },
}

const STEPS = [
  'כל יום פותחים ביטוי חדש ואומרים אותו בקול רם',
  'רואים את התרגום, מבינים איך משתמשים בו',
  'ומקבלים טיפ לאיך לשלב אותו בשפה שלכם.',
]

type Props = { searchParams: Promise<{ error?: string; test?: string }> }

export default async function RitualSalesPage({ searchParams }: Props) {
  const { error, test } = await searchParams
  const samples = await getSamples()
  const price = ritualPrice()
  const launch = isLaunch()

  return (
    <>
      <MetaPixel />
      <main className={`${s.page} ${assistant.variable} ${serif.variable}`} lang="he" dir="rtl">
        <Opening samples={samples} />

        <section className={s.day}>
          <div>
            <h2>השנה אתם לומדים משפט או ביטוי כל יום.</h2>
            <p className={s.lead}>365 ימים בשנה -<br />365 ביטויים שימושיים לחיים.</p>
          </div>
          {samples.length > 0 && (
            <div className={s.sample}>
              <h3>ככה נראה יום אחד:</h3>
              <div className={s.noted}>
                <SampleCalendar samples={samples} full />
                <ul className={s.notes}>
                  <li>הביטוי</li>
                  <li>המשפט שאומרים בקול</li>
                  <li>השאלה האישית</li>
                </ul>
              </div>
            </div>
          )}
        </section>

        <section className={s.quiet}>
          <p className={s.lead}>זה לא עוד קורס דיגיטלי וזו לא תוכנית.</p>
          <h2>זו פגישה של 3 דקות ביום עם עצמכם, באנגלית.</h2>
        </section>

        <section className={s.how}>
          <ol className={s.steps}>
            {STEPS.map((step, i) => (
              <li key={step}><b>{i + 1}</b><p>{step}</p></li>
            ))}
          </ol>
          <h2>3 דקות. תבדקו אותי.</h2>
          <div className={s.lines}>
            <p>שמים את האייקון שלי על מסך הבית, או את התזכורת המובנית ביומן, או שניהם.</p>
            <p>הכל כבר מוכן בשבילכם.</p>
            <p>ועם הקפה של הבוקר לומדים משהו חדש.</p>
          </div>
        </section>

        <section className={s.split}>
          <h2>כל חודש פוקוס על נושא אחר:</h2>
          <div>
            <p className={s.topics}>עבודה, פגישות, נסיעות, כנסים, סמול טוק, פעלים צירופיים ועוד הרבה אחרים.</p>
            <p className={s.lead}>והכל מבוסס על עשור של עבודה עם אנשים בדיוק כמוכם.</p>
          </div>
        </section>

        <section className={s.split}>
          <h2>למי זה מתאים?</h2>
          <div className={s.lines}>
            <p><strong>לרמה בינונית ומעלה.</strong></p>
            <p>למי שצריך אנגלית בעבודה, וגם למי שפשוט נמאס לו להבין הכל ולא להשתמש בזה.</p>
          </div>
        </section>

        <section id="buy" className={s.buy}>
          <Frame>
            <div className={`${c.sheet} ${c.flat} ${s.sheet}`} lang="he" dir="rtl">
              <h2>והמחיר?</h2>
              <RitualCheckout initialPrice={price} testKey={test ?? ''} failed={error === 'payment_failed'}>
                {launch && <p className={s.strong}>{LAUNCH_PRICE} שקלים עד 1 בינואר, כולל.<br />ב-2 בינואר זה עולה ל-{REGULAR_PRICE}.</p>}
                <p>תשלום חד פעמי, משפט ביום כל השנה.</p>
                {/* True only until the first lesson opens */}
                {lessonToday() < '2027-01-01' && <p>נרשמים עכשיו, מתחילים יחד ב-1 בינואר.</p>}
              </RitualCheckout>
            </div>
          </Frame>
        </section>

        <section className={s.paper}>
          <div>
            <h2>המוצר שלכם לתמיד.</h2>
            <dl>
              <div><dt>פספסתם יום?<br />הצטרפתם באמצע השנה?</dt><dd>כל הימים שעברו מחכים לכם.</dd></div>
              <div><dt>אין החזרים על המוצר הזה.</dt></div>
            </dl>
          </div>
        </section>

        <section className={s.end}>
          <div>
            <p className={s.lead}>אני שברתי את הראש על איך להנגיש את השפה לכולם.</p>
            <p className={s.lead}>התפקיד שלכם זה רק ללחוץ על הכפתור ולהתחיל.</p>
            <h2><span className={s.last}>אין יותר קל מזה.<Swoosh /></span></h2>
            <BuyLink paper>יאללה, מתחילים</BuyLink>
            <p className={s.sign}>אוהבת,<br />סשה</p>
          </div>
        </section>
      </main>
    </>
  )
}
