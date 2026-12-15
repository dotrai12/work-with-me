import { describe, expect, it } from 'vitest'
import { DIMENSIONS } from '../config/dimensions'
import { LEVELS } from '../config/levels'
import { QUESTIONS } from '../config/questions'
import type { Answers, AppState, DimensionCode, Question } from '../config/types'
import { buildProfile } from './profile'
import { bandFor, scoreDimensions, strongestDimensions, topTips, workStyleLine } from './scoring'
import { decodeShare, emptyState, encodeShare, sanitize, shareablePayload } from './state'
import { Y2K_ICONS } from '../components/Y2KIcon'
import { AVATAR_ICONS } from '../config/avatars'
import { computeXp } from './xp'

const sum = (w?: Partial<Record<DimensionCode, number>>) => Object.values(w ?? {}).reduce((s, x) => s + (x ?? 0), 0)

/** Picks a slider stop, or the option whose weights sum lowest/highest (first on ties). */
function answerSet(mode: 'left' | 'right' | 'middle'): Answers {
  const answers: Answers = {}
  for (const q of QUESTIONS) {
    if (q.type === 'slider') {
      answers[q.id] = { choice: mode === 'left' ? 0 : mode === 'right' ? 4 : 2 }
    } else if (q.type === 'single' || q.type === 'thisorthat') {
      const sums = q.options.map((o) => sum(o.weights))
      if (!q.options.some((o) => o.weights)) continue
      let pick: number
      if (mode === 'middle') {
        pick = sums.findIndex((s) => s === 0)
        if (pick < 0) continue
      } else {
        const target = mode === 'left' ? Math.min(...sums) : Math.max(...sums)
        pick = sums.indexOf(target)
      }
      answers[q.id] = { choice: pick }
    }
  }
  return answers
}

const scoresOf = (answers: Answers) =>
  Object.fromEntries(Object.values(scoreDimensions(answers)).map((r) => [r.code, r.score])) as Record<DimensionCode, number | null>

describe('bands', () => {
  it('uses 0-34, 35-65 and 66-100', () => {
    expect(bandFor(0)).toBe('A')
    expect(bandFor(34)).toBe('A')
    expect(bandFor(35)).toBe('M')
    expect(bandFor(65)).toBe('M')
    expect(bandFor(66)).toBe('B')
    expect(bandFor(100)).toBe('B')
  })
})

describe('config', () => {
  it('has 62 questions across 11 levels, all with write-my-own', () => {
    expect(QUESTIONS).toHaveLength(62)
    expect(LEVELS).toHaveLength(11)
    expect(QUESTIONS.every((q) => q.allowFreeText)).toBe(true)
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(62)
  })

  it('keeps every weight between -2 and +2 and every dimension fed', () => {
    const fed = new Set<string>()
    for (const q of QUESTIONS as Question[]) {
      if (q.type === 'slider') fed.add(q.dimension)
      if (q.type === 'single' || q.type === 'thisorthat')
        for (const o of q.options)
          for (const [k, v] of Object.entries(o.weights ?? {})) {
            expect(Math.abs(v as number)).toBeLessThanOrEqual(2)
            fed.add(k)
          }
    }
    expect([...fed].sort()).toEqual(DIMENSIONS.map((d) => d.code).sort())
  })

  it('uses only known Y2K icon names, no emoji', () => {
    const icons: string[] = []
    JSON.stringify(QUESTIONS, (k, v) => {
      if (k === 'icon' && typeof v === 'string') icons.push(v)
      return v
    })
    expect(icons.length).toBeGreaterThan(100)
    expect(icons.filter((i) => !Y2K_ICONS[i])).toEqual([])
    expect(AVATAR_ICONS.filter((a) => !Y2K_ICONS[a.name])).toEqual([])
  })
})

describe('avatars', () => {
  it('turns an old emoji avatar into the nearest icon', () => {
    const old = { ...emptyState(), about: { ...emptyState().about, avatar: { kind: 'emoji', value: '🦊' } } }
    expect(sanitize(old)?.about.avatar).toEqual({ kind: 'icon', value: 'Rabbit' })
  })

  it('rejects unknown icon names', () => {
    const bad = { ...emptyState(), about: { ...emptyState().about, avatar: { kind: 'icon', value: 'NotAnIcon' } } }
    expect(sanitize(bad)?.about.avatar).toEqual({ kind: 'initials', value: '' })
  })
})

describe('scoring: all left', () => {
  const s = scoresOf(answerSet('left'))
  it('puts every dimension in pole A', () => {
    for (const d of DIMENSIONS) expect(bandFor(s[d.code]!)).toBe('A')
  })
  it('matches hand-calculated scores', () => {
    expect(s.FOCUS).toBe(0)
    expect(s.CHRONO).toBe(0)
    expect(s.SYNC).toBe(0) // Q4.1 -2 only (Q4.5 tie picks the PROCESS -2 option)
    expect(s.PROCESS).toBe(13) // (-2 + -1) / 2 = -1.5 -> 12.5 -> 13
    expect(s.COLLAB).toBe(13) // Q6.3 floor is -1
    expect(s.PACE).toBe(13) // Q7.6 is -1
    expect(s.SUPPORT).toBe(0) // Q9.5 left choice has no weight
  })
})

describe('scoring: all right', () => {
  const s = scoresOf(answerSet('right'))
  it('puts every dimension in pole B', () => {
    for (const d of DIMENSIONS) expect(bandFor(s[d.code]!)).toBe('B')
  })
  it('matches hand-calculated scores', () => {
    expect(s.FOCUS).toBe(100)
    expect(s.SYNC).toBe(88) // (+2 + +1) / 2 = 1.5 -> 87.5 -> 88
    expect(s.PROCESS).toBe(88)
    expect(s.COLLAB).toBe(100)
    expect(s.PACE).toBe(88)
    expect(s.SUPPORT).toBe(88) // Q9.2 +2, Q9.5 +1
  })
})

describe('scoring: all middle', () => {
  const answers: Answers = { ...answerSet('middle'), 'Q1.5': { choice: 0 }, 'Q2.4': { choice: 0 }, 'Q2.5': { choice: 1 } }
  const results = scoreDimensions(answers)
  it('scores 50 everywhere a middle answer exists', () => {
    for (const d of DIMENSIONS) {
      if (d.code === 'DEADLINE') expect(results.DEADLINE.score).toBeNull() // Q8.3 has no middle option
      else expect(results[d.code].score).toBe(50)
    }
  })
  it('uses the middle label and generic tip', () => {
    expect(results.FOCUS.pole?.label).toBe('Flexible focus')
    expect(results.FOCUS.pole?.tip).toMatch(/either way/)
    expect(results.AGENCY.pole?.label).toBe('Talk It Through')
  })
  it('fills top tips from priority tags and has no work-style line', () => {
    const state: AppState = { ...emptyState(), answers }
    const p = buildProfile(state)
    expect(p.tips.map((t) => t.key)).toEqual(['focusTime', 'urgentContact', 'replyTime'])
    expect(p.workStyle).toBeNull()
  })
})

describe('scoring: mixed with skips and text-only answers', () => {
  const answers: Answers = {
    'Q1.1': { choice: 0 },
    'Q1.2': { skipped: true },
    'Q1.3': { text: 'Depends on the coffee' },
    'Q1.5': { choice: 0 },
    'Q2.1': { text: 'Slow to get back in after calls' },
    'Q2.2': { text: 'Mornings free, please' },
    'Q2.3': { skipped: true },
    'Q3.1': { choice: 4 },
    'Q3.2': { choice: 3, text: 'Afternoons, mostly' },
    'Q4.5': { choice: 1 },
    'Q7.1': { choice: 2 },
    'Q7.2': { choice: 3 },
    'Q9.2': { choice: 4 },
    'Q10.1': { choice: 1 },
  }
  const results = scoreDimensions(answers)

  it('leaves skipped and text-only answers out of the average', () => {
    expect(results.FOCUS.score).toBe(0)
    expect(results.FOCUS.n).toBe(1)
    expect(results.INTERRUPT.score).toBeNull()
    expect(results.CHRONO.score).toBe(88)
    expect(results.PROCESS.score).toBe(25)
    expect(results.SYNC.score).toBe(25)
    expect(results.AGENCY.score).toBe(63)
    expect(results.AGENCY.pole?.label).toBe('Talk It Through')
    expect(results.NOISE.score).toBe(25)
    expect(results.DEADLINE.score).toBeNull()
  })

  it('picks the strongest five and spreads ties across sections', () => {
    const hidden = new Set(['stress'] as const)
    const codes = strongestDimensions(results, hidden).map((r) => r.code)
    expect(codes.slice(0, 5)).toEqual(['FOCUS', 'CHRONO', 'SYNC', 'NOISE', 'PROCESS'])
    const tips = topTips(results, {}, hidden)
    expect(tips).toHaveLength(5)
    expect(tips[0]).toMatchObject({ title: 'Deep Diver' })
  })

  it('keeps the hidden stress card out of the tips', () => {
    const withStress = strongestDimensions(results).map((r) => r.code)
    expect(withStress.slice(0, 2)).toEqual(['FOCUS', 'SUPPORT'])
    const state: AppState = { ...emptyState(), answers }
    const p = buildProfile(state)
    expect(p.tips.some((t) => t.key === 'SUPPORT')).toBe(false)
    expect(p.cards.some((c) => c.id === 'stress')).toBe(false)
  })

  it('builds the one-line work style from the three strongest bands', () => {
    expect(workStyleLine(results, new Set(['stress']))).toBe('A Deep Diver, Night Owl and Writer')
  })

  it("shows the person's own words in place of a spectrum with no scored answers", () => {
    const p = buildProfile({ ...emptyState(), answers })
    const switching = p.cards.find((c) => c.id === 'switching')!
    expect(switching.dims[0].ownWords).toEqual(['Slow to get back in after calls', 'Mornings free, please'])
    expect(switching.notes).toEqual([])
    const energy = p.cards.find((c) => c.id === 'energy')!
    expect(energy.notes).toEqual(['Afternoons, mostly'])
    const focus = p.cards.find((c) => c.id === 'focus')!
    expect(focus.notes).toEqual(['Depends on the coffee'])
  })
})

describe('work style line', () => {
  it('phrases decision style as a verb', () => {
    const r = scoreDimensions({ 'Q1.1': { choice: 0 }, 'Q7.2': { choice: 4 } })
    expect(workStyleLine(r)).toBe('A Deep Diver who likes to Run with it')
    const r2 = scoreDimensions({ 'Q3.3': { choice: 0 }, 'Q7.2': { choice: 0 } })
    expect(workStyleLine(r2)).toBe('An Early Bird who likes Clear direction')
  })
})

describe('XP is separate from the profile', () => {
  it('gives 895 XP and 12 badges for answering everything and clearing every level', () => {
    const answers: Answers = {}
    for (const q of QUESTIONS) {
      if (q.type === 'text') answers[q.id] = { value: 'x' }
      else if (q.type === 'multi') answers[q.id] = { choice: [0] }
      else if (q.type === 'rank') answers[q.id] = { choice: q.options.map((_, i) => i) }
      else if (q.type === 'timerange') answers[q.id] = { choice: [9, 12] }
      else if (q.type === 'quickfire') answers[q.id] = { choice: q.pairs.map(() => 0) }
      else answers[q.id] = { choice: 0 }
    }
    const res = computeXp(answers, LEVELS.map((l) => l.id))
    expect(res).toEqual({ xp: 895, badges: 12, allCleared: true })
    expect(computeXp({ ...answers, 'Q1.1': { choice: 0, text: 'mine' } }, []).xp).toBe(620 + 5)
  })

  it('does not change the profile', () => {
    const answers = answerSet('left')
    const a = buildProfile({ ...emptyState(), answers, completedLevels: [] })
    const b = buildProfile({ ...emptyState(), answers, completedLevels: LEVELS.map((l) => l.id) })
    expect(a).toEqual(b)
  })

  it('gives the same XP whichever answer is picked', () => {
    expect(computeXp(answerSet('left'), []).xp).toBe(computeXp(answerSet('right'), []).xp)
  })
})

describe('share links', () => {
  it('round-trips and leaves hidden cards out', () => {
    const state: AppState = {
      ...emptyState(),
      about: { ...emptyState().about, name: 'Sam', timezone: 'Europe/London' },
      answers: { 'Q1.1': { choice: 0, text: 'Héllo "quotes" 🎉' }, 'Q9.2': { choice: 4 } },
    }
    expect(shareablePayload(state).answers['Q9.2']).toBeUndefined()
    const decoded = decodeShare(encodeShare(state))!
    expect(decoded.about.name).toBe('Sam')
    expect(decoded.answers['Q1.1']).toEqual({ choice: 0, text: 'Héllo "quotes" 🎉' })
    expect(decoded.answers['Q9.2']).toBeUndefined()
    expect(buildProfile(decoded)).toEqual(buildProfile(state))
  })

  it('rejects garbage', () => {
    expect(decodeShare('not-a-real-link')).toBeNull()
  })
})

describe('text exports', () => {
  it('include free text exactly as written and leave hidden cards out', async () => {
    const { toMarkdown, toPlainText } = await import('./exportText')
    const note = 'Mornings are *sacred* — "really"  (two spaces)'
    const state: AppState = {
      ...emptyState(),
      about: { ...emptyState().about, name: 'Sam' },
      answers: { 'Q1.1': { choice: 0, text: note }, 'Q9.2': { choice: 4, text: 'private' }, 'Q11.2': { choice: [0, null, 1, 0, 1, 0] } },
    }
    const p = buildProfile(state)
    const md = toMarkdown(p, 'https://example.test/#p=x')
    expect(md).toContain(note)
    expect(md).toContain('# How to work with Sam')
    expect(md).toContain('This or that: Coffee, Dogs, Beach, Podcasts, Sweet')
    expect(md).not.toContain('private')
    expect(toPlainText(p)).toContain(note)
  })
})
