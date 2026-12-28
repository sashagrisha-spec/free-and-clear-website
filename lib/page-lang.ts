import { blogPosts } from '@/lib/blog-posts'

export type PageLang = 'he' | 'en'

// Route prefixes whose content is written in Hebrew.
// To add a new Hebrew page later, just add its path prefix here.
const HEBREW_PREFIXES = [
  '/anglit-hitech',
  '/courses', // the all-courses hub and the course pages under it are in Hebrew
  '/anglit-iski',
  '/coach-anglit',
  '/hagaya-anglit',
  '/practice-pods',
  '/speak-like-yourself', // also covers /speak-like-yourself-ig and their /success pages
  '/yalla-lachzor-acharei',
]

// Decide the real language of a page from its path.
// Blog posts are data-driven: each post declares its own `lang`.
export function getLangForPath(pathname: string | null | undefined): PageLang {
  if (!pathname) return 'en'

  const blogMatch = pathname.match(/^\/blog\/([^/]+)\/?$/)
  if (blogMatch) {
    const post = blogPosts.find(p => p.slug === blogMatch[1])
    return post?.lang === 'he' ? 'he' : 'en'
  }

  // Daily English Ritual: the checkout is in Hebrew, the lessons under it are in English
  if (/^\/daily-ritual(\/success)?\/?$/.test(pathname)) return 'he'

  // The Hebrew home page, and anything later nested under it
  if (pathname === '/he' || pathname.startsWith('/he/')) return 'he'

  if (HEBREW_PREFIXES.some(prefix => pathname.startsWith(prefix))) {
    return 'he'
  }

  return 'en'
}
