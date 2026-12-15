// Builds the one-page profile from the app state. Used by the profile view and
// the text exports, so everything that ends up on the page is decided here.

import { DIMENSION_BY_CODE } from '../config/dimensions'
import { LEVELS, STRESS_NOTE, type Level } from '../config/levels'
import { QUESTIONS } from '../config/questions'
import type { About, AppState, CardId, DimensionCode, LevelId } from '../config/types'
import { writeOwnText } from './answers'
import { questionDimensions, scoreDimensions, topTips, workStyleLine, type Band, type Tip } from './scoring'
import { computeTags, type TagItem, type TagValue } from './tags'
import { formatBlock, hoursLine, hoursNote, outsideLine, reachBlocks, shortWeekTag, workDaysLine } from './schedule'

export interface DimensionRow {
  code: DimensionCode
  name: string
  poleA: string
  poleB: string
  score: number | null
  band: Band | null
  label: string | null
  /** Shown in place of the spectrum bar when nothing scored feeds this dimension. */
  ownWords?: string[]
}

export interface CardModel {
  id: CardId
  level: Level
  title: string
  dims: DimensionRow[]
  tags: { label: string; items: TagItem[] }[]
  notes: string[]
  footnote?: string
  /** Only set when building with includeHidden (review screen). */
  hidden?: boolean
}

export interface FunCorner {
  hobbies: TagItem[]
  thisOrThat: TagItem[]
  snack?: TagItem
  funFact?: string
  askMe?: string
  talent?: TagItem
  notes: string[]
  hidden?: boolean
}

export interface ProfileModel {
  about: About
  /** "Works Mon, Tue, Thu, Fri, Sat". */
  workDays?: string
  /** "4-day week", when fewer than five days are picked. */
  shortWeek?: string
  /** "9 AM – 1 PM, 6 PM – 9 PM (IST)". */
  workHours?: string
  /** Their own words on their hours. */
  hoursNote?: string
  /** "Outside my hours": when it's OK to message them. */
  outsideHours?: string
  focusHours?: string
  reachHours?: string
  workStyle: string | null
  tips: Tip[]
  cards: CardModel[]
  fun: FunCorner | null
}

/** Tags shown in the header or fun corner rather than on a section card. */
const HEADER_TAGS = new Set(['focusHours'])

export const DEFAULT_HIDDEN: Partial<Record<CardId, boolean>> = { stress: true }

export function hiddenSet(hidden: AppState['hidden']): Set<LevelId> {
  return new Set(Object.entries(hidden).filter(([, v]) => v).map(([k]) => k as LevelId))
}

export function buildProfile(state: AppState, opts: { includeHidden?: boolean } = {}): ProfileModel {
  const { answers, about } = state
  const hidden = hiddenSet(state.hidden)
  const results = scoreDimensions(answers)
  const tags = computeTags(answers)

  const visibleTag = (key: string): TagValue | undefined => {
    const t = tags[key]
    return t && !hidden.has(t.level) ? t : undefined
  }
  const firstValue = (key: string) => visibleTag(key)?.items[0]?.label

  const focus = tags.focusHours && !hidden.has('energy') ? (answers['Q3.5']?.choice as [number, number]) : null
  const reach = reachBlocks(about.workHours, focus)

  const tips = topTips(
    results,
    { focusTime: firstValue('focusTime'), urgentContact: firstValue('urgentContact'), replyTime: firstValue('replyTime') },
    hidden,
  )

  const cards: CardModel[] = []
  for (const level of LEVELS) {
    if (level.id === 'fun' || (hidden.has(level.id) && !opts.includeHidden)) continue
    const qs = QUESTIONS.filter((q) => q.level === level.id)
    const consumed = new Set<string>()

    const dims: DimensionRow[] = []
    for (const code of level.dimensions) {
      const d = DIMENSION_BY_CODE[code]
      const r = results[code]
      const row: DimensionRow = {
        code,
        name: d.name,
        poleA: d.poleA.label,
        poleB: d.poleB.label,
        score: r.score,
        band: r.band,
        label: r.pole?.label ?? null,
      }
      if (r.score === null) {
        const words: string[] = []
        for (const q of qs) {
          const t = writeOwnText(answers[q.id])
          if (t && questionDimensions(q).includes(code) && !consumed.has(q.id)) {
            words.push(t)
            consumed.add(q.id)
          }
        }
        if (!words.length) continue
        row.ownWords = words
      }
      dims.push(row)
    }

    const cardTags: CardModel['tags'] = []
    for (const q of qs) {
      if (!q.tag || HEADER_TAGS.has(q.tag.key)) continue
      const t = tags[q.tag.key]
      if (!t) continue
      if (t.usedText) consumed.add(q.id)
      cardTags.push({ label: t.label, items: t.items })
    }

    const notes = qs
      .filter((q) => !consumed.has(q.id))
      .map((q) => writeOwnText(answers[q.id]))
      .filter((t): t is string => !!t)

    if (!dims.length && !cardTags.length && !notes.length && !opts.includeHidden) continue
    cards.push({
      id: level.id,
      level,
      title: level.title,
      dims,
      tags: cardTags,
      notes,
      footnote: level.id === 'stress' ? STRESS_NOTE : undefined,
      hidden: hidden.has(level.id),
    })
  }

  let fun: FunCorner | null = null
  if (!hidden.has('fun') || opts.includeHidden) {
    const funQs = QUESTIONS.filter((q) => q.level === 'fun')
    const talent = tags.talent
    const notes = funQs
      .filter((q) => !(q.id === 'Q11.6' && talent?.usedText))
      .map((q) => writeOwnText(answers[q.id]))
      .filter((t): t is string => !!t)
    const f: FunCorner = {
      hobbies: tags.hobbies?.items ?? [],
      thisOrThat: tags.thisOrThat?.items ?? [],
      snack: tags.snack?.items[0],
      funFact: tags.funFact?.items[0]?.label,
      askMe: tags.askMe?.items[0]?.label,
      talent: talent?.items[0],
      notes,
      hidden: hidden.has('fun'),
    }
    const empty = !f.hobbies.length && !f.thisOrThat.length && !f.snack && !f.funFact && !f.askMe && !f.talent && !notes.length
    fun = empty && !opts.includeHidden ? null : f
  }

  return {
    about,
    workDays: workDaysLine(about.workDays) ?? undefined,
    shortWeek: shortWeekTag(about.workDays) ?? undefined,
    workHours: hoursLine(about) ?? undefined,
    hoursNote: hoursNote(about.workHours) ?? undefined,
    outsideHours: outsideLine(about.workHours) ?? undefined,
    focusHours: focus ? formatBlock(focus) : undefined,
    reachHours: reach.length ? reach.map(formatBlock).join(', ') : undefined,
    workStyle: workStyleLine(results, hidden),
    tips,
    cards,
    fun,
  }
}
