// XP: game points for taking part. Rewards completion only, never depends on
// which answer someone picks, and never feeds the profile.

import { LEVELS } from '../config/levels'
import { QUESTIONS } from '../config/questions'
import type { About, Answers, LevelId } from '../config/types'
import { isAnswered, writeOwnText } from './answers'

export const XP_PER_ANSWER = 10
export const XP_WRITE_OWN_BONUS = 5
export const XP_PER_LEVEL = 25

/**
 * The scheduling questions in "About you" earn XP like any other: work days, how the workday looks, and (for split
 * shifts and varying hours) messages outside those hours. Free text there earns the same bonus.
 */
export function aboutXp(about: About): number {
  const { workDays: wd, workHours: h } = about
  const asked: { answered: boolean; text: string }[] = [
    { answered: wd.varies || wd.days.length > 0, text: wd.note },
    { answered: h.pattern !== null || !!h.note.trim(), text: h.note },
  ]
  if (h.pattern === 'split' || h.pattern === 'varies') asked.push({ answered: h.outside !== null || !!h.outsideNote.trim(), text: h.outsideNote })
  return asked.reduce((xp, q) => xp + (q.answered ? XP_PER_ANSWER : 0) + (q.text.trim() ? XP_WRITE_OWN_BONUS : 0), 0)
}

export function computeXp(answers: Answers, completedLevels: LevelId[], about?: About) {
  let xp = about ? aboutXp(about) : 0
  for (const q of QUESTIONS) {
    const a = answers[q.id]
    if (isAnswered(q, a)) xp += XP_PER_ANSWER
    if (writeOwnText(a)) xp += XP_WRITE_OWN_BONUS
  }
  const done = LEVELS.filter((l) => completedLevels.includes(l.id))
  xp += done.length * XP_PER_LEVEL
  const allCleared = done.length === LEVELS.length
  return { xp, badges: done.length + (allCleared ? 1 : 0), allCleared }
}
