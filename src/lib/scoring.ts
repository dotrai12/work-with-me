// Trait scoring: how answers become the profile. This is separate from XP
// (see xp.ts) and never depends on it.

import { DIMENSIONS, DIMENSION_BY_CODE, type Pole } from '../config/dimensions'
import { QUESTIONS, SLIDER_WEIGHTS } from '../config/questions'
import type { Answer, Answers, DimensionCode, LevelId, Question, Weights } from '../config/types'

export type Band = 'A' | 'M' | 'B'

export interface DimensionResult {
  code: DimensionCode
  /** 0 to 100, rounded; null when no scored answers feed this dimension. */
  score: number | null
  /** Unrounded score, kept for ranking. */
  raw: number | null
  /** Number of scored items used. */
  n: number
  band: Band | null
  pole: Pole | null
}

/** Dimensions a question can feed. */
export function questionDimensions(q: Question): DimensionCode[] {
  if (q.type === 'slider') return [q.dimension]
  if (q.type === 'single' || q.type === 'thisorthat') {
    const set = new Set<DimensionCode>()
    for (const opt of q.options) for (const k of Object.keys(opt.weights ?? {})) set.add(k as DimensionCode)
    return [...set]
  }
  return []
}

/** Step 1: the item weights for one answer, or null if it has no score. */
export function itemWeights(q: Question, a: Answer | undefined): Weights | null {
  if (!a || a.skipped || typeof a.choice !== 'number') return null
  if (q.type === 'slider') {
    const w = SLIDER_WEIGHTS[a.choice]
    return w === undefined ? null : { [q.dimension]: w }
  }
  if (q.type === 'single' || q.type === 'thisorthat') {
    const opt = q.options[a.choice]
    return opt?.weights && Object.keys(opt.weights).length ? opt.weights : null
  }
  return null
}

/** Collect item scores per dimension. Skipped and text-only answers are left out. */
export function collectItems(answers: Answers, questions: Question[] = QUESTIONS) {
  const items = {} as Record<DimensionCode, number[]>
  for (const d of DIMENSIONS) items[d.code] = []
  for (const q of questions) {
    const w = itemWeights(q, answers[q.id])
    if (!w) continue
    for (const [code, value] of Object.entries(w)) items[code as DimensionCode].push(value as number)
  }
  return items
}

/** Step 2: 50 + 25 x average item score. */
export const toScore = (average: number) => 50 + 25 * average

/** Step 3: 0-34 pole A, 35-65 middle, 66-100 pole B (on the rounded score). */
export function bandFor(score: number): Band {
  if (score <= 34) return 'A'
  if (score >= 66) return 'B'
  return 'M'
}

export function poleFor(code: DimensionCode, band: Band): Pole {
  const d = DIMENSION_BY_CODE[code]
  return band === 'A' ? d.poleA : band === 'B' ? d.poleB : d.middle
}

export function scoreDimensions(answers: Answers, questions: Question[] = QUESTIONS) {
  const items = collectItems(answers, questions)
  const out = {} as Record<DimensionCode, DimensionResult>
  for (const d of DIMENSIONS) {
    const list = items[d.code]
    if (!list.length) {
      out[d.code] = { code: d.code, score: null, raw: null, n: 0, band: null, pole: null }
      continue
    }
    const avg = list.reduce((s, x) => s + x, 0) / list.length
    const raw = toScore(avg)
    const score = Math.round(raw)
    const band = bandFor(score)
    out[d.code] = { code: d.code, score, raw, n: list.length, band, pole: poleFor(d.code, band) }
  }
  return out
}

export interface Tip {
  kind: 'dimension' | 'tag'
  /** Dimension code or tag key. */
  key: string
  title: string
  text: string
}

/**
 * Step 5 helper: the dimensions with a clear lean (outside the middle band),
 * strongest first. Ties prefer dimensions from sections not yet used.
 */
export function strongestDimensions(
  results: Record<DimensionCode, DimensionResult>,
  hiddenSections: Set<LevelId> = new Set(),
): DimensionResult[] {
  const order = DIMENSIONS.map((d) => d.code)
  const candidates = DIMENSIONS.map((d) => results[d.code]).filter(
    (r) => r.raw !== null && r.band !== 'M' && !hiddenSections.has(DIMENSION_BY_CODE[r.code].section),
  )
  const dist = (r: DimensionResult) => Math.abs((r.raw as number) - 50)
  candidates.sort((a, b) => dist(b) - dist(a) || order.indexOf(a.code) - order.indexOf(b.code))

  const picked: DimensionResult[] = []
  const usedSections = new Set<LevelId>()
  const remaining = [...candidates]
  while (remaining.length) {
    const top = dist(remaining[0])
    const tied = remaining.filter((r) => Math.abs(dist(r) - top) < 1e-9)
    const fresh = tied.find((r) => !usedSections.has(DIMENSION_BY_CODE[r.code].section)) ?? tied[0]
    picked.push(fresh)
    usedSections.add(DIMENSION_BY_CODE[fresh.code].section)
    remaining.splice(remaining.indexOf(fresh), 1)
  }
  return picked
}

export interface TagTipSource {
  key: string
  /** First value of the tag, e.g. "Phone call". */
  value: string
}

const TAG_TIP_PRIORITY: { key: string; title: string; text: (v: string) => string }[] = [
  { key: 'focusTime', title: 'Focus time', text: (v) => `My focus time: ${v}.` },
  { key: 'urgentContact', title: 'Urgent contact', text: (v) => `If it's truly urgent, reach me by: ${v.toLowerCase()}.` },
  { key: 'replyTime', title: 'Reply time', text: (v) => `For non-urgent messages, expect a reply ${v.toLowerCase()}.` },
]

/** Step 5: "My top 5 tips for working with me". */
export function topTips(
  results: Record<DimensionCode, DimensionResult>,
  tagValues: Record<string, string | undefined>,
  hiddenSections: Set<LevelId> = new Set(),
  limit = 5,
): Tip[] {
  const tips: Tip[] = strongestDimensions(results, hiddenSections)
    .slice(0, limit)
    .map((r) => ({ kind: 'dimension', key: r.code, title: r.pole!.label, text: r.pole!.tip }))
  for (const t of TAG_TIP_PRIORITY) {
    if (tips.length >= limit) break
    const v = tagValues[t.key]
    if (v) tips.push({ kind: 'tag', key: t.key, title: t.title, text: t.text(v) })
  }
  return tips
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'An' : 'A')

function joinList(items: string[]) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** "My work style in one line", built from the three strongest bands. */
export function workStyleLine(
  results: Record<DimensionCode, DimensionResult>,
  hiddenSections: Set<LevelId> = new Set(),
): string | null {
  const top = strongestDimensions(results, hiddenSections).slice(0, 3)
  if (!top.length) return null
  const agency = top.find((r) => r.code === 'AGENCY')
  const nouns = top.filter((r) => r.code !== 'AGENCY').map((r) => r.pole!.noun)
  const agencyPhrase = agency
    ? agency.band === 'A'
      ? `likes ${agency.pole!.noun}`
      : `likes to ${agency.pole!.noun}`
    : ''
  if (!nouns.length) return `Someone who ${agencyPhrase}`
  const base = `${article(nouns[0])} ${joinList(nouns)}`
  return agency ? `${base} who ${agencyPhrase}` : base
}
