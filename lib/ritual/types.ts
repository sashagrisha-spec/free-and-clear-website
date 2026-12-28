export type Lesson = {
  date: string
  day_number: number
  category: string
  expression_en: string
  meaning_he: string
  usage_en: string
  example_en: string
  example_he: string
  speaking_prompt_en: string
  sentence_starter_en: string
}

export type DayResult =
  | { state: 'no_access' | 'not_started' | 'ended' }
  | { state: 'locked' | 'missing'; today: string; date: string; done_count: number }
  | { state: 'ok'; today: string; date: string; done_count: number; done: boolean; lesson: Lesson }

export type DoneResult = { ok: false } | { ok: true; done: boolean; done_count: number }
