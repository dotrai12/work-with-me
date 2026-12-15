// Work days and working hours from "About you": the choices offered, checks on typed blocks, and how they read
// on the profile. Nothing here is scored.

import type { About, Block, DayGroup, HoursPattern, OutsideHours, WorkDays, WorkHours } from '../config/types'
import { reachRanges } from './time'

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const WEEKDAYS = [0, 1, 2, 3, 4]
/** Free text in "About you" (how the days or hours change, or a note in their own words). */
export const ABOUT_NOTE_MAX = 140
export const MAX_BLOCKS = 3
/** A shift that runs past midnight longer than this is more likely a mixed-up AM or PM. */
const MAX_OVERNIGHT = 16

export const DAYS_VARY_LABEL = 'My days change week to week'

export const PATTERN_OPTIONS: { key: HoursPattern; label: string; icon: string }[] = [
  { key: 'one', label: 'One block (e.g. 9 AM to 5 PM)', icon: 'Sun' },
  { key: 'split', label: 'Split shifts (a few hours in the day, a few in the evening)', icon: 'Columns3' },
  { key: 'varies', label: 'It varies week to week', icon: 'Shuffle' },
]

export const OUTSIDE_OPTIONS: { key: OutsideHours; label: string; icon: string }[] = [
  { key: 'anytime', label: 'Anytime', icon: 'MessageCircle' },
  { key: 'urgent', label: 'Urgent only', icon: 'Siren' },
  { key: 'wait', label: 'Please wait till my next block', icon: 'Hourglass' },
]

export const defaultWorkDays = (): WorkDays => ({ days: [...WEEKDAYS], varies: false, note: '' })

export const defaultWorkHours = (): WorkHours => ({ pattern: null, blocks: [[9, 17.5]], byDay: null, note: '', outside: null, outsideNote: '' })

const sortDays = (days: number[]) => [...new Set(days)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b)

/** "Mon, Tue, Thu, Fri, Sat". */
export const dayList = (days: number[]) => sortDays(days).map((d) => DAY_NAMES[d]).join(', ')

/** A group of days, with runs of three or more joined: "Mon–Thu, Sat". */
export function dayRange(days: number[]): string {
  const d = sortDays(days)
  const out: string[] = []
  for (let i = 0; i < d.length; ) {
    let j = i
    while (j + 1 < d.length && d[j + 1] === d[j] + 1) j++
    if (j - i >= 2) out.push(`${DAY_NAMES[d[i]]}–${DAY_NAMES[d[j]]}`)
    else for (let k = i; k <= j; k++) out.push(DAY_NAMES[d[k]])
    i = j + 1
  }
  return out.join(', ')
}

// ----- Times -----

/** 9 → "9 AM", 17.5 → "5:30 PM", 0 or 24 → "12 AM", 12 → "12 PM". */
export function shortHour(h: number): string {
  const hours = Math.floor(h) % 24
  const mins = Math.round((h - Math.floor(h)) * 60)
  const suffix = hours < 12 ? 'AM' : 'PM'
  return `${hours % 12 || 12}${mins ? `:${mins.toString().padStart(2, '0')}` : ''} ${suffix}`
}

/** The end as hours from the start's midnight: a block that runs past midnight ends after 24. */
export const blockEnd = ([s, e]: Block) => (e <= s ? e + 24 : e)
export const blockLength = (b: Block) => blockEnd(b) - b[0]

export const formatBlock = (b: Block) => `${shortHour(b[0])} – ${shortHour(b[1])}`
export const formatBlocks = (blocks: Block[]) => blocks.map(formatBlock).join(', ')

/** Blocks in the order they start. */
export const sortBlocks = (blocks: Block[]) => [...blocks].sort((a, b) => a[0] - b[0])

/**
 * What's wrong with a set of blocks for one day, if anything: a block that ends when it starts, an overnight block
 * so long it is more likely a mixed-up AM or PM, or two blocks that overlap. Blocks may run past midnight.
 */
export function blockProblem(blocks: Block[]): { index: number; message: string } | null {
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    const n = blocks.length > 1 ? `Block ${i + 1}` : 'That block'
    if (b[0] === b[1] || (b[0] === 0 && b[1] === 24)) return { index: i, message: `${n} finishes when it starts. When does it end?` }
    if (b[1] < b[0] && blockLength(b) > MAX_OVERNIGHT)
      return {
        index: i,
        message: `${n} runs from ${shortHour(b[0])} to ${shortHour(b[1])} the next day, ${blockLength(b)} hours. Check the AM and PM?`,
      }
  }
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const [as, ae] = [blocks[i][0], blockEnd(blocks[i])]
      for (const shift of [-24, 0, 24]) {
        const [bs, be] = [blocks[j][0] + shift, blockEnd(blocks[j]) + shift]
        if (as < be && bs < ae) return { index: j, message: `Blocks ${i + 1} and ${j + 1} overlap. Can you move one?` }
      }
    }
  }
  return null
}

/** The first problem in any group of days, named by its days. */
export function groupsProblem(groups: DayGroup[]): string | null {
  for (const g of groups) {
    if (!g.days.length) return 'One set of hours has no days picked. Tap the days it is for, or remove it.'
    const p = blockProblem(g.blocks)
    if (p) return `${dayRange(g.days)}: ${p.message}`
  }
  return null
}

// ----- Time zone -----

/** Short names people know that the browser doesn't give for every zone. */
const ABBR: Record<string, string> = { 'Asia/Kolkata': 'IST', 'Asia/Calcutta': 'IST', 'Asia/Colombo': 'SLST' }

/** "IST", "EST", "CET", or "GMT+5:30" when the zone has no common short name. */
export function tzAbbr(zone: string, date = new Date()): string {
  if (ABBR[zone]) return ABBR[zone]
  let fallback = ''
  for (const locale of ['en-US', 'en-GB', 'en-AU']) {
    try {
      const name = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: 'short' }).formatToParts(date).find((p) => p.type === 'timeZoneName')?.value
      if (!name) continue
      if (/^[A-Z]{2,5}$/.test(name)) return name
      fallback ||= name
    } catch {
      return zone
    }
  }
  return fallback || zone
}

// ----- On the profile -----

/** "Works Mon, Tue, Thu, Fri, Sat", or how the days change. */
export function workDaysLine(wd: WorkDays): string | null {
  if (wd.varies) return wd.note.trim() ? `Days change week to week: ${wd.note.trim()}` : 'Days change week to week'
  return wd.days.length ? `Works ${dayList(wd.days)}` : null
}

/** "4-day week" when fewer than five days are picked. */
export function shortWeekTag(wd: WorkDays): string | null {
  const n = sortDays(wd.days).length
  return !wd.varies && n > 0 && n < 5 ? `${n}-day week` : null
}

/** The working hours without the time zone: "9 AM – 1 PM, 6 PM – 9 PM", or "Mon–Thu: …; Sat: …". */
export function hoursText(h: WorkHours): string | null {
  switch (h.pattern) {
    case 'one':
    case 'split':
      if (h.byDay?.length) return h.byDay.map((g) => `${dayRange(g.days)}: ${formatBlocks(sortBlocks(g.blocks))}`).join('; ')
      return h.blocks.length ? formatBlocks(sortBlocks(h.blocks)) : null
    case 'varies':
      return h.note.trim() ? `Varies: ${h.note.trim()}` : 'Varies week to week'
    default:
      return null
  }
}

/** "9 AM – 1 PM, 6 PM – 9 PM (IST)". */
export function hoursLine(about: About): string | null {
  const t = hoursText(about.workHours)
  return t ? `${t} (${tzAbbr(about.timezone)})` : null
}

/** A note in their own words on the hours (for "It varies" the note is the hours, so it isn't repeated). */
export const hoursNote = (h: WorkHours) => (h.pattern !== 'varies' && h.note.trim() ? h.note.trim() : null)

/** "Urgent only", or their own words. Only asked for split shifts and varying hours. */
export function outsideLine(h: WorkHours): string | null {
  if (h.pattern !== 'split' && h.pattern !== 'varies') return null
  const pick = OUTSIDE_OPTIONS.find((o) => o.key === h.outside)?.label
  const own = h.outsideNote.trim()
  if (pick && own) return `${pick} ("${own}")`
  return pick ?? (own || null)
}

/**
 * Working hours minus focus hours, when the hours are the same every working day. Overnight blocks count on
 * from midnight, so a block of 10 PM to 2 AM stays one stretch.
 */
export function reachBlocks(h: WorkHours, focus: [number, number] | null): [number, number][] {
  if ((h.pattern !== 'one' && h.pattern !== 'split') || h.byDay?.length) return []
  return sortBlocks(h.blocks).flatMap((b) => reachRanges([b[0], blockEnd(b)], focus))
}
