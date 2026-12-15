// XP: game points for taking part. Rewards completion only, never depends on
// which answer someone picks, and never feeds the profile.

import { LEVELS } from '../config/levels'
import { QUESTIONS } from '../config/questions'
import type { Answers, LevelId } from '../config/types'
import { isAnswered, writeOwnText } from './answers'

export const XP_PER_ANSWER = 10
export const XP_WRITE_OWN_BONUS = 5
export const XP_PER_LEVEL = 25

export function computeXp(answers: Answers, completedLevels: LevelId[]) {
  let xp = 0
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
