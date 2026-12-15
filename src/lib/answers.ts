import type { Answer, Question } from '../config/types'

/** True when the answer has a chosen option, value or "Write my own" text. */
export function isAnswered(q: Question, a: Answer | undefined): boolean {
  if (!a || a.skipped) return false
  return hasChoice(q, a) || !!a.text?.trim()
}

export function hasChoice(q: Question, a: Answer | undefined): boolean {
  if (!a || a.skipped) return false
  if (q.type === 'text') return !!a.value?.trim()
  const c = a.choice
  if (c === undefined || c === null) return false
  if (typeof c === 'number') return true
  if (q.type === 'quickfire') return c.some((x) => x !== null)
  return c.length > 0
}

/** "Write my own" text, when it is a note on top of the answer (not the answer itself). */
export function writeOwnText(a: Answer | undefined): string | undefined {
  const t = a?.text?.trim()
  return t ? a!.text : undefined
}
