import { describe, expect, it } from 'vitest'
import type { AppState, WorkHours } from '../config/types'
import { buildProfile } from './profile'
import { blockProblem, dayRange, defaultWorkHours, groupsProblem, hoursLine, outsideLine, shortHour, shortWeekTag, tzAbbr, workDaysLine } from './schedule'
import { emptyState, sanitize } from './state'
import { toPlainText } from './exportText'
import { computeXp } from './xp'

const hours = (h: Partial<WorkHours>): WorkHours => ({ ...defaultWorkHours(), ...h })
const stateWith = (patch: Partial<AppState['about']>): AppState => {
  const s = emptyState()
  return { ...s, about: { ...s.about, timezone: 'Asia/Kolkata', ...patch } }
}

describe('work days', () => {
  it('starts on Mon to Fri', () => {
    expect(emptyState().about.workDays).toEqual({ days: [0, 1, 2, 3, 4], varies: false, note: '' })
  })

  it('lists the days, and tags a short week with the real count', () => {
    expect(workDaysLine({ days: [0, 1, 3, 4, 5], varies: false, note: '' })).toBe('Works Mon, Tue, Thu, Fri, Sat')
    expect(shortWeekTag({ days: [0, 1, 3, 4, 5], varies: false, note: '' })).toBeNull()
    expect(shortWeekTag({ days: [0, 1, 2, 3], varies: false, note: '' })).toBe('4-day week')
    expect(shortWeekTag({ days: [6, 5, 4, 3, 2, 1, 0], varies: false, note: '' })).toBeNull()
  })

  it('says how the days change when they vary', () => {
    expect(workDaysLine({ days: [0], varies: true, note: 'Set by the rota' })).toBe('Days change week to week: Set by the rota')
    expect(shortWeekTag({ days: [0], varies: true, note: '' })).toBeNull()
  })

  it('joins runs of three or more days', () => {
    expect(dayRange([0, 1, 2, 3, 5])).toBe('Mon–Thu, Sat')
    expect(dayRange([5, 6])).toBe('Sat, Sun')
  })
})

describe('working hours', () => {
  it('shows short times and the time zone', () => {
    expect(shortHour(9)).toBe('9 AM')
    expect(shortHour(17.5)).toBe('5:30 PM')
    expect(shortHour(24)).toBe('12 AM')
    const about = stateWith({ workHours: hours({ pattern: 'split', blocks: [[18, 21], [9, 13]] }) }).about
    expect(hoursLine(about)).toBe('9 AM – 1 PM, 6 PM – 9 PM (IST)')
  })

  it('shows each group of days when the hours differ by day', () => {
    const about = stateWith({
      workHours: hours({ pattern: 'split', byDay: [{ days: [0, 1, 2, 3], blocks: [[9, 13], [18, 21]] }, { days: [5], blocks: [[10, 14]] }] }),
    }).about
    expect(hoursLine(about)).toBe('Mon–Thu: 9 AM – 1 PM, 6 PM – 9 PM; Sat: 10 AM – 2 PM (IST)')
  })

  it('names common time zones', () => {
    expect(tzAbbr('Asia/Kolkata')).toBe('IST')
    expect(tzAbbr('Asia/Colombo')).toBe('SLST')
    expect(tzAbbr('UTC')).toBe('UTC')
    expect(tzAbbr('Asia/Tokyo')).toMatch(/^(JST|GMT\+9)$/)
  })

  it('allows blocks that run past midnight, but not overlaps or zero-length blocks', () => {
    expect(blockProblem([[22, 2]])).toBeNull()
    expect(blockProblem([[9, 13], [18, 21]])).toBeNull()
    expect(blockProblem([[9, 13], [13, 17]])).toBeNull()
    expect(blockProblem([[9, 9]])?.message).toMatch(/finishes when it starts/)
    expect(blockProblem([[9, 13], [12, 15]])).toEqual({ index: 1, message: 'Blocks 1 and 2 overlap. Can you move one?' })
    expect(blockProblem([[22, 2], [1, 4]])?.index).toBe(1)
    expect(blockProblem([[1, 4], [22, 2]])?.index).toBe(1)
    expect(blockProblem([[9, 5]])?.message).toMatch(/Check the AM and PM/)
    expect(groupsProblem([{ days: [], blocks: [[9, 13]] }])).toMatch(/no days picked/)
    expect(groupsProblem([{ days: [5], blocks: [[9, 13], [10, 11]] }])).toMatch(/^Sat: Blocks 1 and 2 overlap/)
  })

  it('asks about messages outside the hours only for split shifts and varying hours', () => {
    expect(outsideLine(hours({ pattern: 'one', outside: 'urgent' }))).toBeNull()
    expect(outsideLine(hours({ pattern: 'split', outside: 'urgent' }))).toBe('Urgent only')
    expect(outsideLine(hours({ pattern: 'varies', outside: 'wait', outsideNote: 'Unless the site is down' }))).toBe(
      'Please wait till my next block ("Unless the site is down")',
    )
  })
})

describe('profile header', () => {
  it('shows days, hours, outside-hours and best hours to reach', () => {
    const s = stateWith({
      workDays: { days: [0, 1, 3, 4], varies: false, note: '' },
      workHours: hours({ pattern: 'split', blocks: [[9, 13], [18, 21]], outside: 'urgent' }),
    })
    s.answers['Q3.5'] = { choice: [9, 11] }
    const p = buildProfile(s)
    expect(p.workDays).toBe('Works Mon, Tue, Thu, Fri')
    expect(p.shortWeek).toBe('4-day week')
    expect(p.workHours).toBe('9 AM – 1 PM, 6 PM – 9 PM (IST)')
    expect(p.outsideHours).toBe('Urgent only')
    expect(p.reachHours).toBe('11 AM – 1 PM, 6 PM – 9 PM')
    expect(toPlainText(p)).toContain('Works Mon, Tue, Thu, Fri (4-day week) · Working hours: 9 AM – 1 PM, 6 PM – 9 PM (IST) · Outside my hours: Urgent only')
  })

  it('shows hours that vary in their own words', () => {
    const p = buildProfile(stateWith({ workHours: hours({ pattern: 'varies', note: "Rotating shifts, I'll share my week each Monday" }) }))
    expect(p.workHours).toBe("Varies: Rotating shifts, I'll share my week each Monday (IST)")
    expect(p.reachHours).toBeUndefined()
  })
})

describe('saved answers', () => {
  it('turns an older single start and finish into one block', () => {
    const s = emptyState() as unknown as { about: Record<string, unknown> }
    s.about.workHours = [8, 16]
    delete s.about.workDays
    const clean = sanitize(s)!
    expect(clean.about.workHours).toMatchObject({ pattern: 'one', blocks: [[8, 16]], byDay: null })
    expect(clean.about.workDays.days).toEqual([0, 1, 2, 3, 4])
  })

  it('drops bad blocks and days, and keeps at most three blocks', () => {
    const s = emptyState() as unknown as { about: Record<string, unknown> }
    s.about.workDays = { days: [9, 2, 2, -1, 'x'], varies: false, note: 'n'.repeat(500) }
    s.about.workHours = { pattern: 'split', blocks: [[9, 10], [11, 12], [13, 14], [15, 16], ['a', 2]], byDay: [{ days: [], blocks: [[1, 2]] }], outside: 'never' }
    const clean = sanitize(s)!
    expect(clean.about.workDays).toEqual({ days: [2], varies: false, note: 'n'.repeat(140) })
    expect(clean.about.workHours.blocks).toHaveLength(3)
    expect(clean.about.workHours.byDay).toBeNull()
    expect(clean.about.workHours.outside).toBeNull()
  })
})

describe('XP for the scheduling questions', () => {
  it('gives 10 per answer and 5 more for free text, whatever is picked', () => {
    const base = computeXp({}, []).xp
    expect(base).toBe(0)
    const one = stateWith({ workHours: hours({ pattern: 'one' }) }).about
    expect(computeXp({}, [], one).xp).toBe(20)
    const split = stateWith({ workDays: { days: [0], varies: false, note: 'Fridays off' }, workHours: hours({ pattern: 'split', outside: 'anytime' }) }).about
    expect(computeXp({}, [], split).xp).toBe(35)
  })
})
