import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { ALLOWED_AVATAR_ICONS, LEGACY_EMOJI_AVATARS } from '../config/avatars'
import { LEVELS } from '../config/levels'
import { QUESTION_BY_ID } from '../config/questions'
import type { AppState, Answers, LevelId, ThemeId } from '../config/types'
import { DEFAULT_HIDDEN } from './profile'

export const STORAGE_KEY = 'work-with-me:v1'

export function defaultTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function emptyState(): AppState {
  return {
    version: 1,
    about: {
      name: '',
      role: '',
      team: '',
      pronouns: '',
      timezone: defaultTimezone(),
      workHours: [9, 17.5],
      avatar: { kind: 'initials', value: '' },
    },
    answers: {},
    hidden: { ...DEFAULT_HIDDEN },
    completedLevels: [],
    theme: 'lagoon',
  }
}

const THEMES: ThemeId[] = ['lagoon', 'sunset', 'grape']
const LEVEL_IDS = LEVELS.map((l) => l.id)

/** Initials, or one of the known avatar icons. Older emoji avatars become the nearest icon. */
function sanitizeAvatar(raw: { kind?: unknown; value?: unknown } | undefined, fallback: AppState['about']['avatar']): AppState['about']['avatar'] {
  if (!raw) return fallback
  const value = String(raw.value ?? '')
  if (raw.kind === 'initials') return { kind: 'initials', value: value.slice(0, 8) }
  const icon = raw.kind === 'emoji' ? LEGACY_EMOJI_AVATARS[value] : raw.kind === 'icon' ? value : undefined
  return icon && ALLOWED_AVATAR_ICONS.has(icon) ? { kind: 'icon', value: icon } : fallback
}

/** Accept only known shapes, so a hand-edited link or old storage can't break the app. */
export function sanitize(input: unknown): AppState | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as Partial<AppState>
  const base = emptyState()
  const about = { ...base.about, ...(raw.about ?? {}) }
  for (const k of ['name', 'role', 'team', 'pronouns', 'timezone'] as const) {
    about[k] = typeof about[k] === 'string' ? about[k].slice(0, 120) : ''
  }
  if (!about.timezone) about.timezone = base.about.timezone
  if (!Array.isArray(about.workHours) || about.workHours.length !== 2 || about.workHours.some((n) => typeof n !== 'number'))
    about.workHours = base.about.workHours
  about.avatar = sanitizeAvatar(about.avatar as { kind?: unknown; value?: unknown } | undefined, base.about.avatar)

  const answers: Answers = {}
  for (const [id, a] of Object.entries(raw.answers ?? {})) {
    if (!QUESTION_BY_ID[id] || !a || typeof a !== 'object') continue
    const clean: Answers[string] = {}
    if (a.skipped) clean.skipped = true
    if (typeof a.choice === 'number' || Array.isArray(a.choice)) clean.choice = a.choice
    if (typeof a.value === 'string') clean.value = a.value.slice(0, 140)
    if (typeof a.text === 'string') clean.text = a.text.slice(0, 280)
    answers[id] = clean
  }

  const hidden: AppState['hidden'] = {}
  for (const [k, v] of Object.entries(raw.hidden ?? DEFAULT_HIDDEN)) if (LEVEL_IDS.includes(k as LevelId)) hidden[k as LevelId] = !!v

  return {
    version: 1,
    about,
    answers,
    hidden,
    completedLevels: (raw.completedLevels ?? []).filter((l): l is LevelId => LEVEL_IDS.includes(l as LevelId)),
    theme: THEMES.includes(raw.theme as ThemeId) ? (raw.theme as ThemeId) : 'lagoon',
  }
}

export function loadState(): AppState | null {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return s ? sanitize(JSON.parse(s)) : null
  } catch {
    return null
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the app still works for this visit.
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

/** Only cards the person left visible are included in a share link. */
export function shareablePayload(state: AppState): AppState {
  const answers: Answers = {}
  for (const [id, a] of Object.entries(state.answers)) {
    const q = QUESTION_BY_ID[id]
    if (!q || state.hidden[q.level]) continue
    answers[id] = a
  }
  return { ...state, answers }
}

export function encodeShare(state: AppState): string {
  return compressToEncodedURIComponent(JSON.stringify(shareablePayload(state)))
}

export function decodeShare(fragment: string): AppState | null {
  try {
    const json = decompressFromEncodedURIComponent(fragment)
    return json ? sanitize(JSON.parse(json)) : null
  } catch {
    return null
  }
}

export function shareUrl(state: AppState): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#p=${encodeShare(state)}`
}
