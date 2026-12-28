import { Assistant, Source_Serif_4 } from 'next/font/google'

// English and numbers are always Source Serif 4, Hebrew is always Assistant.
export const assistant = Assistant({ subsets: ['hebrew', 'latin'], weight: ['400', '600', '700', '800'], display: 'swap', variable: '--ritual-he' })
export const serif = Source_Serif_4({ subsets: ['latin'], axes: ['opsz'], display: 'swap', variable: '--ritual-en' })
