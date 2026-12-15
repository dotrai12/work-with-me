import type { Answer, Question } from '../config/types'
import { formatRange } from './time'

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

/** Labels for a slider's five stops, as quick-reply chips under Pip's "A or B?" message. */
export const SLIDER_CHIPS = ['Totally A', 'Mostly A', 'A bit of both', 'Mostly B', 'Totally B'] as const

/** A slider answer as the person's chat reply, e.g. "Mostly: I'd rather finish one thing first". */
export function sliderReply(q: { left: string; right: string }, stop: number): string {
  if (stop === 2) return 'A bit of both, depends on the day'
  const strength = stop === 0 || stop === 4 ? 'Totally' : 'Mostly'
  return `${strength}: ${stop < 2 ? q.left : q.right}`
}

/** A saved answer as the words of a chat reply, for the conversation history. */
export function describeAnswer(q: Question, a: Answer | undefined): string {
  if (!a || a.skipped) return 'Skip this one'
  const parts: string[] = []
  const c = a.choice
  switch (q.type) {
    case 'single':
    case 'thisorthat':
      if (typeof c === 'number' && q.options[c]) parts.push(q.options[c].label)
      break
    case 'slider':
      if (typeof c === 'number') parts.push(sliderReply(q, c))
      break
    case 'multi':
      if (Array.isArray(c) && c.length) parts.push((c as number[]).map((i) => q.options[i]?.label).filter(Boolean).join(', '))
      break
    case 'rank':
      if (Array.isArray(c) && c.length)
        parts.push(
          (c as number[])
            .slice(0, q.top)
            .map((i, n) => `${n + 1}. ${q.options[i]?.label}`)
            .join('  '),
        )
      break
    case 'timerange':
      if (Array.isArray(c) && c.length === 2) parts.push(formatRange(c as [number, number]))
      break
    case 'quickfire':
      if (Array.isArray(c))
        parts.push(
          c
            .map((pick, i) => (pick === null || pick === undefined ? null : q.pairs[i]?.[pick]?.label))
            .filter(Boolean)
            .join(', '),
        )
      break
    case 'text':
      if (a.value?.trim()) parts.push(a.value.trim())
      break
  }
  const own = writeOwnText(a)?.trim()
  if (own && q.type !== 'text') parts.push(`"${own}"`)
  return parts.filter(Boolean).join(' · ') || 'Skip this one'
}
