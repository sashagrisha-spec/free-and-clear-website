import type { ReactNode } from 'react'
import s from './landing.module.css'

export const Arrow = () => (
  <svg className={s.arrow} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m6-6-6 6 6 6" /></svg>
)

export const BuyLink = ({ children, paper = false }: { children: ReactNode; paper?: boolean }) => (
  <a className={`${s.button} ${paper ? s.paperButton : ''}`} href="#buy">{children}<Arrow /></a>
)

// The one hand-drawn yellow line. At most three on the whole page.
export const Swoosh = () => (
  <svg className={s.swoosh} viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12C80 4 150 4 296 10" /></svg>
)
