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
  /** Smaller text under the label, e.g. a time range. Not shown on the profile. */
  hint?: string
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

/** One stretch of work, in hours from midnight. An end at or before the start runs past midnight. */
export type Block = [number, number]

/** Days are 0 (Mon) to 6 (Sun). */
export interface WorkDays {
  days: number[]
  /** "My days change week to week": `note` then says how. */
  varies: boolean
  /** Free text, up to 140 characters: how the days change, or a note in their own words. */
  note: string
}

export type HoursPattern = 'one' | 'split' | 'varies'
export type OutsideHours = 'anytime' | 'urgent' | 'wait'

/** Blocks that apply on some of the work days, when the hours aren't the same every day. */
export interface DayGroup {
  days: number[]
  blocks: Block[]
}

export interface WorkHours {
  /** null until "How does your workday usually look?" is answered. */
  pattern: HoursPattern | null
  /** One block, or up to 3 for split shifts. Used when `byDay` is null. */
  blocks: Block[]
  /** Split shifts that differ by day: one entry per group of days. */
  byDay: DayGroup[] | null
  /** For "It varies", how it varies; otherwise an optional note in their own words. */
  note: string
  /** "When is it OK to message you outside these hours?" (split shifts and varying hours only). */
  outside: OutsideHours | null
  outsideNote: string
}

export interface About {
  name: string
  role: string
  team: string
  pronouns: string
  timezone: string
  workDays: WorkDays
  workHours: WorkHours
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
