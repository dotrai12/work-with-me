import { CHARACTERS, type CharacterId } from '../../config/characters'
import { LEVELS } from '../../config/levels'
import { questionsForLevel } from '../../config/questions'
import type { About, Answer, LevelId, Question } from '../../config/types'

// The whole conversation as one list of steps. Each step belongs to one chat: Pip's (welcome, "About you"
// and the wrap-up) or the chat with the character who runs that level.

export type TextField = 'name' | 'role' | 'team' | 'pronouns'
export type AboutStep =
  | TextField
  | 'avatar'
  | 'timezone'
  | 'workDays'
  /** "How does your workday usually look?": one block, split shifts, or it varies. */
  | 'hoursPattern'
  /** One block: start, then finish, typed. */
  | 'hoursStart'
  | 'hoursEnd'
  /** Split shifts: the blocks, and whether they're the same every working day. */
  | 'hoursSplit'
  /** It varies: in their own words. */
  | 'hoursVaries'
  /** Split shifts and varying hours: is it OK to message outside them? */
  | 'outside'

export type Pos =
  | { kind: 'welcome' }
  | { kind: 'about'; step: AboutStep }
  | { kind: 'question'; level: LevelId; q: Question; index: number; total: number; part?: 'start' | 'end' }
  | { kind: 'done' }

export const ABOUT_STEPS: AboutStep[] = [
  'name',
  'avatar',
  'role',
  'team',
  'pronouns',
  'timezone',
  'workDays',
  'hoursPattern',
  'hoursStart',
  'hoursEnd',
  'hoursSplit',
  'hoursVaries',
  'outside',
]
const TEXT_FIELDS: AboutStep[] = ['name', 'role', 'team', 'pronouns']
export const isTextField = (s: AboutStep): s is TextField => TEXT_FIELDS.includes(s)
export const isHours = (s: AboutStep) => s === 'hoursStart' || s === 'hoursEnd'

/** Whether an "About you" step is asked, given the answer to "How does your workday usually look?". */
export function aboutStepApplies(step: AboutStep, about: About): boolean {
  const p = about.workHours.pattern
  switch (step) {
    case 'hoursStart':
    case 'hoursEnd':
      return p === 'one'
    case 'hoursSplit':
      return p === 'split'
    case 'hoursVaries':
      return p === 'varies'
    case 'outside':
      return p === 'split' || p === 'varies'
    default:
      return true
  }
}

/** Steps that aren't asked (the working-hours branches not taken) are passed over everywhere. */
export const stepApplies = (p: Pos, about: About) => p.kind !== 'about' || aboutStepApplies(p.step, about)

/** The next step that is asked after step i. */
export function stepAfter(i: number, about: About): number {
  let n = i + 1
  while (n < SEQ.length - 1 && !stepApplies(SEQ[n], about)) n++
  return n
}

/** The step asked before step i. */
export function stepBefore(i: number, about: About): number {
  let n = i - 1
  while (n > 0 && !stepApplies(SEQ[n], about)) n--
  return n
}

/** Step i is the last one asked before the conversation moves to another chat. */
export const endsStretchFor = (i: number, about: About) => i + 1 < SEQ.length && threadOf(SEQ[stepAfter(i, about)]) !== threadOf(SEQ[i])

/** Welcome, "About you", then every level's questions in order (a time range is asked as two questions), then the end. */
export const SEQ: Pos[] = (() => {
  const seq: Pos[] = [{ kind: 'welcome' }, ...ABOUT_STEPS.map((step) => ({ kind: 'about' as const, step }))]
  for (const l of LEVELS) {
    const qs = questionsForLevel(l.id)
    qs.forEach((q, index) => {
      const base = { kind: 'question' as const, level: l.id, q, index, total: qs.length }
      if (q.type === 'timerange') seq.push({ ...base, part: 'start' }, { ...base, part: 'end' })
      else seq.push(base)
    })
  }
  seq.push({ kind: 'done' })
  return seq
})()

/** Which chat a step happens in. */
export const threadOf = (p: Pos): CharacterId => (p.kind === 'question' ? p.level : 'pip')

export const firstOfLevel = (level: LevelId) => SEQ.findIndex((p) => p.kind === 'question' && p.level === level)

/** The first step of a chat: Pip's starts with the welcome. */
export const firstOfThread = (id: CharacterId) => (id === 'pip' ? 0 : firstOfLevel(id))

/** The step opens a level: its first question (or the first half of it). */
export const opensLevel = (i: number) => {
  const p = SEQ[i]
  return p.kind === 'question' && p.index === 0 && p.part !== 'end'
}

/** Step i is the last before the conversation moves to another chat. */
export const endsStretch = (i: number) => i + 1 < SEQ.length && threadOf(SEQ[i + 1]) !== threadOf(SEQ[i])

/** The chats in the order they come up. */
export const THREAD_ORDER: CharacterId[] = CHARACTERS.map((c) => c.id)

/** The time already given for one half of a time range, if any. */
export function rangeHalf(a: Answer | undefined, part: 'start' | 'end'): number | undefined {
  const c = a?.choice
  if (!Array.isArray(c) || c.length !== 2 || typeof c[0] !== 'number' || typeof c[1] !== 'number') return undefined
  return part === 'start' ? c[0] : c[1]
}
