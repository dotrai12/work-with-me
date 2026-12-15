// Shared types for the questionnaire config, answers and app state.

export type DimensionCode =
  | 'FOCUS'
  | 'INTERRUPT'
  | 'CHRONO'
  | 'SYNC'
  | 'BREVITY'
  | 'DIRECT'
  | 'PROCESS'
  | 'FB_TIMING'
  | 'FB_FRAME'
  | 'COLLAB'
  | 'AGENCY'
  | 'PACE'
  | 'BASIS'
  | 'PLAN'
  | 'DEADLINE'
  | 'SUPPORT'
  | 'NOISE'
  | 'BOUNDARY'

export type LevelId =
  | 'focus'
  | 'switching'
  | 'energy'
  | 'communication'
  | 'feedback'
  | 'collaboration'
  | 'decisions'
  | 'planning'
  | 'stress'
  | 'environment'
  | 'fun'

/** Weights for one option: item scores from -2 to +2, keyed by dimension. */
export type Weights = Partial<Record<DimensionCode, number>>

export interface Option {
  label: string
  icon?: string
  weights?: Weights
  /** Choosing this option opens the "Write my own" box (e.g. "Something else"). */
  opensText?: boolean
}

export interface TagDef {
  key: string
  /** Label shown on the profile, e.g. "Reply time". */
  label: string
}

interface BaseQuestion {
  id: string
  level: LevelId
  prompt: string
  /** Short source note shown under the question. */
  source?: string
  tag?: TagDef | null
  allowFreeText: boolean
}

export interface SingleQuestion extends BaseQuestion {
  type: 'single'
  options: Option[]
}

export interface ThisOrThatQuestion extends BaseQuestion {
  type: 'thisorthat'
  options: [Option, Option]
}

export interface SliderQuestion extends BaseQuestion {
  type: 'slider'
  left: string
  right: string
  dimension: DimensionCode
}

export interface MultiQuestion extends BaseQuestion {
  type: 'multi'
  options: Option[]
  max?: number
}

export interface RankQuestion extends BaseQuestion {
  type: 'rank'
  options: Option[]
  /** How many of the top items are used. */
  top: number
}

export interface TimeRangeQuestion extends BaseQuestion {
  type: 'timerange'
  defaultRange: [number, number]
  /** The chat asks for the two times one at a time: these are Pip's two questions. */
  startPrompt: string
  endPrompt: string
}

export interface ShortTextQuestion extends BaseQuestion {
  type: 'text'
  maxLength: number
  placeholder?: string
}

export interface QuickfireQuestion extends BaseQuestion {
  type: 'quickfire'
  pairs: [Option, Option][]
  secondsPerPair: number
}

export type Question =
  | SingleQuestion
  | ThisOrThatQuestion
  | SliderQuestion
  | MultiQuestion
  | RankQuestion
  | TimeRangeQuestion
  | ShortTextQuestion
  | QuickfireQuestion

/**
 * One stored answer.
 * - single / thisorthat / slider: choice is an option or stop index
 * - multi: choice is a list of option indexes
 * - rank: choice is the full order of option indexes
 * - timerange: choice is [startHour, endHour] (half-hour steps)
 * - quickfire: choice is one entry per pair: 0, 1 or null (ran out of time)
 * - text: value holds the short text answer
 * text is the optional "Write my own" note, shown exactly as written.
 */
export interface Answer {
  choice?: number | number[] | (number | null)[]
  value?: string
  text?: string
  skipped?: boolean
}

export type Answers = Record<string, Answer>

export interface Avatar {
  /** 'icon' holds a Lucide icon name from config/avatars.ts. */
  kind: 'initials' | 'icon'
  value: string
}

export interface About {
  name: string
  role: string
  team: string
  pronouns: string
  timezone: string
  workHours: [number, number]
  avatar: Avatar
}

export type ThemeId = 'lagoon' | 'sunset' | 'grape'

/** Profile cards: one per scored level plus the fun corner. */
export type CardId = Exclude<LevelId, 'fun'> | 'fun'

export interface AppState {
  version: 1
  about: About
  answers: Answers
  hidden: Partial<Record<CardId, boolean>>
  completedLevels: LevelId[]
  theme: ThemeId
}
