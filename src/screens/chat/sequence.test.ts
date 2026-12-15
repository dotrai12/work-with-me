import { describe, expect, it } from 'vitest'
import { CHARACTERS, CHARACTER_BY_ID } from '../../config/characters'
import { LEVELS } from '../../config/levels'
import { emptyState } from '../../lib/state'
import type { About, HoursPattern } from '../../config/types'
import { SEQ, endsStretch, endsStretchFor, firstOfThread, stepAfter, stepBefore, threadOf } from './sequence'

describe('characters', () => {
  it('gives every level exactly one character, plus Pip', () => {
    expect(CHARACTERS[0].id).toBe('pip')
    expect(CHARACTERS.slice(1).map((c) => c.level)).toEqual(LEVELS.map((l) => l.id))
    expect(new Set(CHARACTERS.map((c) => c.name)).size).toBe(CHARACTERS.length)
  })
})

describe('the conversation', () => {
  it('runs in Pip\'s chat, then each level\'s chat in order, then back to Pip', () => {
    const order: string[] = []
    for (const p of SEQ) {
      const t = threadOf(p)
      if (order[order.length - 1] !== t) order.push(t)
    }
    expect(order).toEqual(['pip', ...LEVELS.map((l) => l.id), 'pip'])
  })

  it('puts every question in its own level\'s chat', () => {
    for (const p of SEQ) if (p.kind === 'question') expect(CHARACTER_BY_ID[threadOf(p)].level).toBe(p.level)
  })

  it('marks where each chat hands over to the next', () => {
    const ends = SEQ.map((_, i) => i).filter(endsStretch)
    expect(ends).toHaveLength(LEVELS.length + 1)
    expect(SEQ[ends[0]]).toEqual({ kind: 'about', step: 'outside' })
    for (const l of LEVELS) expect(threadOf(SEQ[firstOfThread(l.id)])).toBe(l.id)
  })
})

describe('working hours in "About you"', () => {
  const withPattern = (pattern: HoursPattern | null): About => {
    const a = emptyState().about
    return { ...a, workHours: { ...a.workHours, pattern } }
  }
  const at = (step: string) => SEQ.findIndex((p) => p.kind === 'about' && p.step === step)
  const stepName = (i: number) => {
    const p = SEQ[i]
    return p.kind === 'about' ? p.step : p.kind
  }
  /** The "About you" steps asked, in order, from work days on. */
  const walk = (about: About) => {
    const out: string[] = []
    for (let i = at('workDays'); SEQ[i].kind === 'about'; i = stepAfter(i, about)) out.push(stepName(i))
    return out
  }

  it('asks work days before working hours', () => {
    expect(at('workDays')).toBe(at('timezone') + 1)
    expect(at('hoursPattern')).toBe(at('workDays') + 1)
  })

  it('asks start then finish for one block, and nothing about messages outside it', () => {
    expect(walk(withPattern('one'))).toEqual(['workDays', 'hoursPattern', 'hoursStart', 'hoursEnd'])
    expect(endsStretchFor(at('hoursEnd'), withPattern('one'))).toBe(true)
  })

  it('asks for the blocks, then messages outside them, for split shifts', () => {
    expect(walk(withPattern('split'))).toEqual(['workDays', 'hoursPattern', 'hoursSplit', 'outside'])
    expect(stepBefore(at('outside'), withPattern('split'))).toBe(at('hoursSplit'))
  })

  it('skips the times for hours that vary', () => {
    expect(walk(withPattern('varies'))).toEqual(['workDays', 'hoursPattern', 'hoursVaries', 'outside'])
    expect(stepBefore(at('hoursVaries'), withPattern('varies'))).toBe(at('hoursPattern'))
  })
})
