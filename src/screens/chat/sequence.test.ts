import { describe, expect, it } from 'vitest'
import { CHARACTERS, CHARACTER_BY_ID } from '../../config/characters'
import { LEVELS } from '../../config/levels'
import { SEQ, endsStretch, firstOfThread, threadOf } from './sequence'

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
    expect(SEQ[ends[0]]).toEqual({ kind: 'about', step: 'hoursEnd' })
    for (const l of LEVELS) expect(threadOf(SEQ[firstOfThread(l.id)])).toBe(l.id)
  })
})
