// Tags: short facts shown as chips or lists. Not scored.

import { QUESTIONS } from '../config/questions'
import type { Answers, LevelId, Question } from '../config/types'
import { formatRange } from './time'

export interface TagItem {
  label: string
  icon?: string
}

export interface TagValue {
  key: string
  label: string
  level: LevelId
  questionId: string
  items: TagItem[]
  /** True when the "Write my own" text was used as the tag value (e.g. "Something else"). */
  usedText?: boolean
}

export function tagForQuestion(q: Question, answers: Answers): TagValue | null {
  if (!q.tag) return null
  const a = answers[q.id]
  if (!a || a.skipped) return null
  const base = { key: q.tag.key, label: q.tag.label, level: q.level, questionId: q.id }
  const c = a.choice

  switch (q.type) {
    case 'single':
    case 'thisorthat': {
      if (typeof c !== 'number') return null
      const opt = q.options[c]
      if (!opt) return null
      if (opt.opensText) {
        const t = a.text?.trim()
        return t ? { ...base, items: [{ label: a.text!, icon: opt.icon }], usedText: true } : { ...base, items: [{ label: opt.label, icon: opt.icon }] }
      }
      return { ...base, items: [{ label: opt.label, icon: opt.icon }] }
    }
    case 'multi': {
      if (!Array.isArray(c) || !c.length) return null
      const items = (c as number[])
        .slice()
        .sort((x, y) => x - y)
        .map((i) => q.options[i])
        .filter(Boolean)
        .map((o) => ({ label: o.label, icon: o.icon }))
      return items.length ? { ...base, items } : null
    }
    case 'rank': {
      if (!Array.isArray(c) || !c.length) return null
      const items = (c as number[])
        .slice(0, q.top)
        .map((i) => q.options[i])
        .filter(Boolean)
        .map((o) => ({ label: o.label, icon: o.icon }))
      return items.length ? { ...base, items } : null
    }
    case 'timerange': {
      if (!Array.isArray(c) || c.length !== 2) return null
      return { ...base, items: [{ label: formatRange(c as [number, number]) }] }
    }
    case 'quickfire': {
      if (!Array.isArray(c)) return null
      const items = c
        .map((pick, i) => (pick === null || pick === undefined ? null : q.pairs[i]?.[pick as number]))
        .filter((o): o is NonNullable<typeof o> => !!o)
        .map((o) => ({ label: o.label, icon: o.icon }))
      return items.length ? { ...base, items } : null
    }
    case 'text': {
      const v = a.value?.trim()
      return v ? { ...base, items: [{ label: a.value! }] } : null
    }
    default:
      return null
  }
}

export function computeTags(answers: Answers): Record<string, TagValue> {
  const out: Record<string, TagValue> = {}
  for (const q of QUESTIONS) {
    const t = tagForQuestion(q, answers)
    if (t) out[t.key] = t
  }
  return out
}
