import confetti from 'canvas-confetti'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AVATAR_ICONS } from '../config/avatars'
import { ETHICS_NOTE, LEVELS, LEVEL_BY_ID, STRESS_NOTE, type Level } from '../config/levels'
import { QUESTIONS, WRITE_OWN_MAX, questionsForLevel } from '../config/questions'
import type { About, Answer, Answers, AppState, LevelId, Question, SingleQuestion, SliderQuestion, ThisOrThatQuestion } from '../config/types'
import { BOT, BotLine, ChatShell, MeLine, ReplyButton, ToolButton, TypingLine, useReveal } from '../components/chat'
import { MultiInput, QuickfireInput, RankInput } from '../components/inputs'
import { LevelIcon, ProgressBar, prefersReducedMotion } from '../components/ui'
import { Y2KIcon } from '../components/Y2KIcon'
import { SLIDER_CHIPS, describeAnswer, hasChoice, isAnswered } from '../lib/answers'
import { scoreDimensions } from '../lib/scoring'
import { playSound, type SoundName } from '../lib/sounds'
import { formatHour, parseTime } from '../lib/time'

// ---------- The conversation, as one list of steps ----------

type TextField = 'name' | 'role' | 'team' | 'pronouns'
type AboutStep = TextField | 'avatar' | 'timezone' | 'hoursStart' | 'hoursEnd'

type Pos =
  | { kind: 'welcome' }
  | { kind: 'about'; step: AboutStep }
  | { kind: 'question'; level: LevelId; q: Question; index: number; total: number; part?: 'start' | 'end' }
  | { kind: 'done' }

const ABOUT_STEPS: AboutStep[] = ['name', 'avatar', 'role', 'team', 'pronouns', 'timezone', 'hoursStart', 'hoursEnd']
const TEXT_FIELDS: AboutStep[] = ['name', 'role', 'team', 'pronouns']
const isTextField = (s: AboutStep): s is TextField => TEXT_FIELDS.includes(s)
const isHours = (s: AboutStep) => s === 'hoursStart' || s === 'hoursEnd'

/** Welcome, "About you", then every level's questions in order (a time range is asked as two questions), then the end. */
const SEQ: Pos[] = (() => {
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

const firstOfLevel = (level: LevelId) => SEQ.findIndex((p) => p.kind === 'question' && p.level === level)
/** The step opens a level: its first question (or the first half of it). */
const opensLevel = (i: number) => {
  const p = SEQ[i]
  return p.kind === 'question' && p.index === 0 && p.part !== 'end'
}
/** The level that has just ended before step i, if step i follows a level's last question. */
const levelEndedBefore = (i: number): LevelId | undefined => {
  const prev = SEQ[i - 1]
  const p = SEQ[i]
  if (prev?.kind !== 'question') return undefined
  if (p.kind === 'question' && p.level === prev.level) return undefined
  return prev.level
}

const PLACEHOLDERS: Record<TextField, string> = {
  name: 'e.g. Sam Rivera',
  role: 'e.g. Product designer',
  team: 'e.g. Growth',
  pronouns: 'Or type your own, e.g. she/they',
}
const PRONOUNS = ['she/her', 'he/him', 'they/them', 'Prefer not to say']

function timezones(current: string): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []
    return list.includes(current) ? list : [current, ...list]
  } catch {
    return [current]
  }
}
const tzName = (z: string) => z.replace(/_/g, ' ')
const firstName = (about: About) => about.name.trim().split(/\s+/)[0] ?? ''

/** The one-line "what this says about you" shown when a level is cleared. */
function levelReveal(level: Level, answers: Answers): string {
  if (level.id === 'fun') return 'Your Fun corner is ready. People love this bit.'
  const results = scoreDimensions(answers)
  const scored = level.dimensions.map((c) => results[c]).filter((r) => r.raw !== null)
  if (!scored.length) return 'Anything you wrote in your own words will show on your profile.'
  scored.sort((a, b) => Math.abs(b.raw! - 50) - Math.abs(a.raw! - 50))
  return scored[0].pole!.reveal
}

/** The time already given for one half of a time range, if any. */
function rangeHalf(a: Answer | undefined, part: 'start' | 'end'): number | undefined {
  const c = a?.choice
  if (!Array.isArray(c) || c.length !== 2 || typeof c[0] !== 'number' || typeof c[1] !== 'number') return undefined
  return part === 'start' ? c[0] : c[1]
}

/** The current question is the page heading. It doesn't take focus, so the chat box keeps the cursor. */
function Heading({ children }: { children: ReactNode }) {
  return <h1 className="chat-question">{children}</h1>
}

// ---------- Level markers ----------

function LevelDivider({ level }: { level: Level }) {
  return (
    <div className="chat-divider" role="separator" aria-label={`Level ${level.number} of ${LEVELS.length}: ${level.funName}`}>
      <span>
        <LevelIcon name={level.icon} size={14} /> Level {level.number} of {LEVELS.length} · {level.funName}
      </span>
    </div>
  )
}

function BadgeCard({ level, answers }: { level: Level; answers: Answers }) {
  return (
    <div className="chat-badge">
      <span className="y2k-orb chat-badge-orb">
        <LevelIcon name={level.icon} size={26} />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-widest text-accent-700">Badge unlocked</span>
        <span className="block font-bold text-slate-900">
          Level {level.number} cleared: {level.funName}!
        </span>
        <span className="mt-0.5 block text-sm text-slate-700">{levelReveal(level, answers)}</span>
      </span>
    </div>
  )
}

// ---------- Reply options for a level question ----------

type Change = (patch: Partial<Answer>, opts?: { advance?: boolean; openText?: boolean }) => void

function QuestionReplies({ q, answer, onChange }: { q: Question; answer: Answer; onChange: Change }) {
  const wrap = (node: ReactNode, hint?: string) => (
    <>
      {hint && <p className="chat-hint">{hint}</p>}
      {node}
    </>
  )
  switch (q.type) {
    case 'single':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} />, 'Tap a reply')
    case 'thisorthat':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} pair />, 'This or that?')
    case 'slider':
      return wrap(<SliderReplies q={q} answer={answer} onChange={onChange} />, 'A or B? Tap a reply')
    case 'multi':
      return wrap(<div className="chat-card"><MultiInput q={q} answer={answer} onChange={onChange} /></div>, 'Pick, then press Send')
    case 'rank':
      return wrap(<div className="chat-card"><RankInput q={q} answer={answer} onChange={onChange} /></div>, 'Put them in order, then press Send')
    case 'timerange':
      return wrap(null, 'Type the time in the box below, with AM or PM')
    case 'quickfire':
      return wrap(<div className="chat-card"><QuickfireInput q={q} answer={answer} onChange={onChange} /></div>)
    case 'text':
      return wrap(null, 'Type your answer in the box below')
  }
}

function ReplyList({ q, answer, onChange, pair }: { q: SingleQuestion | ThisOrThatQuestion; answer: Answer; onChange: Change; pair?: boolean }) {
  return (
    <div role="radiogroup" aria-label={q.prompt} className={pair ? 'mx-auto grid max-w-md grid-cols-2 gap-2' : 'flex flex-col items-center gap-2'}>
      {q.options.map((opt, i) => (
        <ReplyButton
          key={opt.label}
          icon={opt.icon}
          selected={answer.choice === i}
          onSelect={() => onChange({ choice: i }, opt.opensText ? { openText: true } : { advance: true })}
        >
          {opt.label}
        </ReplyButton>
      ))}
    </div>
  )
}

/** A or B on a five-point scale, as a row of short quick-reply chips. */
function SliderReplies({ q, answer, onChange }: { q: SliderQuestion; answer: Answer; onChange: Change }) {
  return (
    <div role="radiogroup" aria-label={`A: ${q.left}. B: ${q.right}`} className="flex flex-wrap justify-center gap-2">
      {SLIDER_CHIPS.map((label, stop) => (
        <ReplyButton key={stop} chip selected={answer.choice === stop} onSelect={() => onChange({ choice: stop }, { advance: true })}>
          {label}
        </ReplyButton>
      ))}
    </div>
  )
}

/** Pip's question; an A-or-B question lays out both options in the same message. */
function QuestionText({ q, text }: { q?: Question; text: ReactNode }) {
  if (q?.type !== 'slider') return <>{text}</>
  return (
    <>
      {text}
      <span className="chat-pole">
        <b aria-hidden="true">A</b>
        <span>
          <span className="sr-only">A: </span>
          {q.left}
        </span>
      </span>
      <span className="chat-pole">
        <b aria-hidden="true">B</b>
        <span>
          <span className="sr-only">B: </span>
          {q.right}
        </span>
      </span>
    </>
  )
}

// ---------- The chat ----------

/**
 * The whole app as one chat with Pip: a welcome, "About you", then all 11 levels in order, with a marker
 * as each level starts and a badge as it ends. `editLevel` opens the chat at one level (from the review
 * screen) and hands back when that level is done.
 */
export function ChatFlow({
  state,
  hasProgress,
  editLevel,
  onAbout,
  onAnswer,
  onCompleteLevel,
  onStartFresh,
  onFinish,
  onOpenGuide,
  onReview,
  onResearch,
  onEditDone,
}: {
  state: AppState
  hasProgress: boolean
  editLevel?: LevelId
  onAbout: (a: About) => void
  onAnswer: (id: string, a: Answer) => void
  onCompleteLevel: (level: LevelId) => void
  /** Clears saved answers (after confirming); returns false if the person cancelled. */
  onStartFresh: () => boolean
  onFinish: () => void
  onOpenGuide: () => void
  onReview: () => void
  onResearch: () => void
  onEditDone: () => void
}) {
  const { about, answers } = state
  const historyFrom = editLevel ? firstOfLevel(editLevel) : 1
  const [pos, setPos] = useState(() => (editLevel ? firstOfLevel(editLevel) : 0))
  // Decided once, so the welcome doesn't change mid-chat as details get saved.
  const [returning, setReturning] = useState(hasProgress && !editLevel)
  const [welcomeReply, setWelcomeReply] = useState('')
  /** What was typed at each step, so going back shows it again. */
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [draft, setDraft] = useState('')
  /** Pip's "try again" message when a typed time can't be read. */
  const [retry, setRetry] = useState<string | null>(null)
  /** The start of a time range, held until the end time is given. */
  const [rangeStart, setRangeStart] = useState<Record<string, number>>({})
  /** The level just cleared in this visit: its badge gets the confetti. */
  const [justCleared, setJustCleared] = useState<LevelId | null>(null)
  const [pickTz, setPickTz] = useState(false)
  const [showWhy, setShowWhy] = useState(false)
  const [detectedTz] = useState(about.timezone)
  const zones = useMemo(() => timezones(about.timezone), [about.timezone])
  const logRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLDivElement>(null)
  const composeRef = useRef<HTMLTextAreaElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)
  const celebrated = useRef(-1)
  const reduced = prefersReducedMotion()

  const cur = SEQ[pos]
  const me = about.name.trim() || 'Me'
  const name = firstName(about)
  const allDone = LEVELS.every((l) => state.completedLevels.includes(l.id))

  useEffect(() => () => window.clearTimeout(advanceTimer.current), [])

  /** Where a returning visitor picks up: the first detail or question still to answer. */
  const resumeAt = () => {
    if (!about.name.trim()) return 1
    const i = SEQ.findIndex((p) => p.kind === 'question' && p.part !== 'end' && !isAnswered(p.q, answers[p.q.id]))
    return i === -1 ? SEQ.length - 1 : i
  }

  // ----- What Pip says -----

  const typeToStart = cur.kind === 'welcome' && !returning

  /** The question at a step. */
  const prompt = (p: Pos): string => {
    switch (p.kind) {
      case 'welcome':
        return ''
      case 'about':
        switch (p.step) {
          case 'name':
            return 'First things first: what should I call you?'
          case 'avatar':
            return `${name ? `Nice to meet you, ${name}! ` : ''}Pick an avatar for your profile.`
          case 'role':
            return "What's your role?"
          case 'team':
            return 'And which team are you on?'
          case 'pronouns':
            return 'What pronouns do you use?'
          case 'timezone':
            return `Your time zone looks like ${tzName(detectedTz)}. Is that right?`
          case 'hoursStart':
            return 'What time do you usually start work? Add AM or PM, e.g. 9 AM'
          case 'hoursEnd':
            return 'Last one: when do you usually finish? e.g. 5:30 PM'
        }
        return ''
      case 'question':
        if (p.q.type === 'timerange') return p.part === 'end' ? p.q.endPrompt : p.q.startPrompt
        return p.q.prompt
      case 'done':
        return `That's all ${LEVELS.length} levels${name ? `, ${name}` : ''}! Your "how to work with me" guide is ready.`
    }
  }

  /** The person's reply to a finished step, for the conversation history. */
  const reply = (p: Pos): { text: string; muted: boolean } => {
    if (p.kind === 'about') {
      switch (p.step) {
        case 'avatar': {
          const pick = about.avatar.kind === 'icon' ? AVATAR_ICONS.find((a) => a.name === about.avatar.value) : undefined
          return { text: pick ? `The ${pick.label.toLowerCase()} one` : 'Just my initials', muted: false }
        }
        case 'timezone':
          return { text: tzName(about.timezone), muted: false }
        case 'hoursStart':
          return { text: formatHour(about.workHours[0]), muted: false }
        case 'hoursEnd':
          return { text: formatHour(about.workHours[1]), muted: false }
        default: {
          const v = about[p.step].trim()
          if (p.step === 'pronouns' && !v) return { text: 'Prefer not to say', muted: false }
          return v ? { text: v, muted: false } : { text: '(no answer)', muted: true }
        }
      }
    }
    if (p.kind === 'question') {
      const a = answers[p.q.id]
      if (p.q.type === 'timerange' && p.part) {
        const h = p.part === 'start' ? (rangeStart[p.q.id] ?? rangeHalf(a, 'start')) : rangeHalf(a, 'end')
        return h === undefined ? { text: '(no answer)', muted: true } : { text: formatHour(h), muted: false }
      }
      return { text: describeAnswer(p.q, a), muted: !isAnswered(p.q, a) }
    }
    return { text: '', muted: true }
  }

  /** The welcome messages; the first is the heading while it's the current step. */
  const welcome = (heading: boolean): ReactNode[] => {
    const H = (text: ReactNode) => (heading ? <Heading>{text}</Heading> : text)
    if (returning) {
      return [
        <BotLine>
          {H(`Welcome back${name ? `, ${name}` : ''}! ${allDone ? 'Your guide is ready whenever you are.' : 'Want to pick up where you left off?'}`)}
        </BotLine>,
        <BotLine note>Quick note: {ETHICS_NOTE}</BotLine>,
      ]
    }
    return [
      <BotLine>{H(`Heyyy, I'm ${BOT}! Let's build your "how to work with me" page so your team stops guessing.`)}</BotLine>,
      <BotLine>
        {LEVELS.length} short levels, about 60 quick taps, 8 to 12 minutes, all right here in our chat. Tap a reply or type your own, no wrong answers.
      </BotLine>,
      <BotLine>It all stays on your device unless you share it. Pinky promise.</BotLine>,
      <BotLine note>Quick note: {ETHICS_NOTE} Curious about the science? Tap Research up top.</BotLine>,
      <BotLine>Ready? Type "let's go" below and hit Send.</BotLine>,
    ]
  }

  /** Messages that come before a step's question: a cleared level's badge, and a new level's marker and hello. */
  const leadIn = (i: number): ReactNode[] => {
    const out: ReactNode[] = []
    const ended = i > historyFrom ? levelEndedBefore(i) : undefined
    if (ended && state.completedLevels.includes(ended)) out.push(<BadgeCard level={LEVEL_BY_ID[ended]} answers={answers} />)
    if (opensLevel(i)) {
      const p = SEQ[i] as Extract<Pos, { kind: 'question' }>
      const level = LEVEL_BY_ID[p.level]
      out.push(<LevelDivider level={level} />)
      out.push(
        <BotLine>
          {level.number === 1 && !editLevel ? `On to the levels${name ? `, ${name}` : ''}! ` : ''}
          Level {level.number}: <strong>{level.funName}</strong>. {level.blurb} {p.total} quick ones.
        </BotLine>,
      )
      if (level.id === 'stress') out.push(<BotLine note>{STRESS_NOTE}</BotLine>)
    }
    return out
  }

  // The current step: its lead-in, then the question, revealed one message at a time.
  const currentMessages: ReactNode[] =
    cur.kind === 'welcome'
      ? welcome(true)
      : [
          ...leadIn(pos),
          <BotLine>
            <Heading>{prompt(cur)}</Heading>
            {cur.kind === 'question' && <QuestionText q={cur.q} text={null} />}
            {cur.kind === 'question' && cur.q.source && cur.part !== 'end' && (
              <span className="mt-1 block text-[11px] font-normal opacity-70">{cur.q.source}</span>
            )}
          </BotLine>,
        ]
  const { shown, typing } = useReveal(pos, currentMessages.length)

  // A level cleared in this visit gets the level-up sound and confetti as its badge appears.
  const ended = pos > historyFrom ? levelEndedBefore(pos) : undefined
  useEffect(() => {
    if (!ended || ended !== justCleared || shown < 1 || celebrated.current === pos) return
    celebrated.current = pos
    playSound('levelUp')
    void confetti({ particleCount: 110, spread: 75, origin: { y: 0.35 }, disableForReducedMotion: true })
  }, [ended, justCleared, shown, pos])
  useEffect(() => () => {
    confetti.reset()
  }, [])

  // ----- The compose box -----

  const question = cur.kind === 'question' ? cur : null
  const isTimeStep = (cur.kind === 'about' && isHours(cur.step)) || question?.q.type === 'timerange'
  const answer: Answer = question ? (answers[question.q.id] && !answers[question.q.id].skipped ? answers[question.q.id] : {}) : {}
  const ownTextQuestion = question && question.q.type === 'text'
  /** Where the compose box writes: Pip's own draft, the short-text answer, or the "in my own words" note. */
  const composeMode: 'draft' | 'value' | 'note' | 'none' =
    typeToStart || (cur.kind === 'about' && (isTextField(cur.step) || isHours(cur.step))) || isTimeStep
      ? 'draft'
      : ownTextQuestion
        ? 'value'
        : question
          ? 'note'
          : 'none'
  const composed = composeMode === 'draft' ? draft : composeMode === 'value' ? (answer.value ?? '') : composeMode === 'note' ? (answer.text ?? '') : ''
  const composeMax = composeMode === 'value' && question?.q.type === 'text' ? question.q.maxLength : composeMode === 'note' ? WRITE_OWN_MAX : 60

  const canSend =
    !typing &&
    (composeMode === 'draft'
      ? draft.trim().length > 0
      : cur.kind === 'about' && cur.step === 'timezone'
        ? true
        : question
          ? hasChoice(question.q, answer) || !!answer.text?.trim() || question.q.type === 'rank'
          : false)

  // Keep the cursor in the chat box: once Pip has finished typing, put it back (mouse and trackpad only,
  // so phones don't pop the keyboard up at every step).
  useEffect(() => {
    if (typing || composeMode === 'none') return
    if (window.matchMedia?.('(pointer: fine)').matches) composeRef.current?.focus({ preventScroll: true })
  }, [typing, pos, composeMode])

  useLayoutEffect(() => {
    const log = logRef.current
    if (!log) return
    if (typing || cur.kind === 'welcome') log.scrollTop = log.scrollHeight
    else if (currentRef.current) log.scrollTop = Math.max(0, currentRef.current.offsetTop - 12)
  }, [typing, shown, pickTz, showWhy, retry, pos, cur.kind])

  // ----- Moving through the chat -----

  /** Moving forward plays the "send" sound unless another is given; going back is quiet. */
  const goTo = (n: number, sound: SoundName | null = n > pos ? 'send' : null) => {
    window.clearTimeout(advanceTimer.current)
    if (sound) playSound(sound)
    setDrafts((d) => ({ ...d, [pos]: draft }))
    const p = SEQ[n]
    let next = drafts[n]
    if (next === undefined) {
      if (p.kind === 'about' && isTextField(p.step)) next = about[p.step]
      else if (p.kind === 'question' && p.q.type === 'timerange' && p.part) {
        const h = p.part === 'start' ? (rangeStart[p.q.id] ?? rangeHalf(answers[p.q.id], 'start')) : rangeHalf(answers[p.q.id], 'end')
        next = h === undefined ? '' : formatHour(h)
      } else next = ''
    }
    setDraft(next)
    setRetry(null)
    setPickTz(false)
    setShowWhy(false)
    setPos(n)
  }

  /** On to the next step; finishing a level's last question clears the level. */
  const next = (sound?: SoundName) => {
    if (cur.kind === 'question' && levelEndedBefore(pos + 1) === cur.level) {
      onCompleteLevel(cur.level)
      setJustCleared(cur.level)
      if (editLevel) {
        playSound('levelUp')
        onEditDone()
        return
      }
    }
    goTo(pos + 1, sound)
  }

  /** Show the tapped reply as selected for a moment, then move on. */
  const nextSoon = () => {
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => next(), reduced ? 120 : 380)
  }

  const setAbout = <K extends keyof About>(k: K, v: About[K]) => onAbout({ ...about, [k]: v })

  /** Reads a typed time, or asks again. End times may be midnight (12 AM), read as the end of the day. */
  const readTime = (asEnd: boolean, after?: number): number | null => {
    const t = parseTime(draft)
    if (!t.ok) {
      setRetry(
        t.reason === 'ampm'
          ? `Is that ${draft.trim()} AM or PM? Try something like "${draft.trim()} AM".`
          : `Hmm, I couldn't read that time. Try something like "9 AM" or "5:30 PM".`,
      )
      playSound('receive')
      return null
    }
    const h = asEnd && t.hour === 0 ? 24 : t.hour
    if (after !== undefined && h <= after) {
      setRetry(`That's not after ${formatHour(after)}. When does it end? Add AM or PM.`)
      playSound('receive')
      return null
    }
    return h
  }

  const change: Change = (patch, opts = {}) => {
    if (!question) return
    const nextAnswer: Answer = { ...answer, ...patch }
    delete nextAnswer.skipped
    onAnswer(question.q.id, nextAnswer)
    if (opts.openText) {
      window.setTimeout(() => composeRef.current?.focus(), 50)
      return
    }
    // Tapping a reply sends it, unless they are also typing a note to go with it.
    if (opts.advance && !answer.text?.trim()) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = window.setTimeout(() => next(), reduced ? 150 : 480)
    }
  }

  const send = () => {
    if (!canSend) return
    window.clearTimeout(advanceTimer.current)
    if (typeToStart) {
      onStartFresh()
      setWelcomeReply(draft.trim())
      goTo(1)
      return
    }
    if (cur.kind === 'about') {
      if (isTextField(cur.step)) setAbout(cur.step, cur.step === 'pronouns' && draft.trim() === 'Prefer not to say' ? '' : draft.trim())
      if (cur.step === 'hoursStart') {
        const h = readTime(false)
        if (h === null) return
        setAbout('workHours', [h, about.workHours[1]])
      }
      if (cur.step === 'hoursEnd') {
        const h = readTime(true, about.workHours[0])
        if (h === null) return
        setAbout('workHours', [about.workHours[0], h])
      }
      next()
      return
    }
    if (question) {
      const { q } = question
      if (q.type === 'timerange') {
        if (question.part === 'start') {
          const h = readTime(false)
          if (h === null) return
          setRangeStart((r) => ({ ...r, [q.id]: h }))
        } else {
          const start = rangeStart[q.id] ?? rangeHalf(answers[q.id], 'start') ?? q.defaultRange[0]
          const h = readTime(true, start)
          if (h === null) return
          onAnswer(q.id, { ...answer, choice: [start, h] })
        }
      } else if (q.type === 'rank' && !hasChoice(q, answer)) {
        // Rank starts in a sensible order; sending accepts it.
        onAnswer(q.id, { ...answer, choice: q.options.map((_, i) => i) })
      }
      next()
    }
  }

  const back = () => goTo(pos - 1)
  const canBack = pos > historyFrom

  // ----- Reply options for the current step -----

  const replies = (): ReactNode => {
    if (cur.kind === 'welcome') {
      return returning ? (
        <div className="flex flex-wrap justify-center gap-2">
          <ReplyButton
            role="button"
            icon={allDone ? 'Sparkles' : 'Rocket'}
            selected={false}
            onSelect={() => {
              if (allDone) return onOpenGuide()
              setWelcomeReply('Continue where I left off')
              goTo(resumeAt(), 'open')
            }}
          >
            {allDone ? 'Open my guide' : 'Continue where I left off'}
          </ReplyButton>
          <ReplyButton
            role="button"
            icon="Undo2"
            selected={false}
            onSelect={() => {
              if (!onStartFresh()) return
              setReturning(false)
              setWelcomeReply('Start over')
              setRangeStart({})
              setDrafts({})
              goTo(1, 'open')
              setDraft('') // the saved details were just cleared
            }}
          >
            Start over
          </ReplyButton>
        </div>
      ) : (
        <p className="chat-hint">Type in the box below</p>
      )
    }
    if (cur.kind === 'about') {
      switch (cur.step) {
        case 'avatar':
          return (
            <div role="radiogroup" aria-label="Avatar" className="flex flex-col items-center gap-2">
              <p className="chat-hint">Tap one</p>
              <div className="flex max-w-sm flex-wrap justify-center gap-1.5">
                {AVATAR_ICONS.map(({ name: icon, label }) => {
                  const on = about.avatar.kind === 'icon' && about.avatar.value === icon
                  return (
                    <button
                      key={icon}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={label}
                      onClick={() => {
                        playSound('tap')
                        setAbout('avatar', { kind: 'icon', value: icon })
                        nextSoon()
                      }}
                      className={`chat-avatar-pick ${on ? 'is-selected' : ''}`}
                    >
                      <Y2KIcon name={icon} size={36} className="rounded-full!" />
                    </button>
                  )
                })}
              </div>
              <ReplyButton
                selected={about.avatar.kind === 'initials'}
                onSelect={() => {
                  setAbout('avatar', { kind: 'initials', value: '' })
                  nextSoon()
                }}
              >
                Just my initials
              </ReplyButton>
            </div>
          )
        case 'pronouns':
          return (
            <>
              <p className="chat-hint">Tap one, or type your own below</p>
              <div role="radiogroup" aria-label="Pronouns" className="flex flex-wrap justify-center gap-2">
                {PRONOUNS.map((p) => {
                  const value = p === 'Prefer not to say' ? '' : p
                  return (
                    <ReplyButton
                      key={p}
                      selected={draft === p}
                      onSelect={() => {
                        setDraft(p)
                        setAbout('pronouns', value)
                        nextSoon()
                      }}
                    >
                      {p}
                    </ReplyButton>
                  )
                })}
              </div>
            </>
          )
        case 'timezone':
          return (
            <div className="flex flex-col items-center gap-2">
              <ReplyButton role="button" icon="Globe" selected={false} onSelect={() => next()}>
                Yes, that's right
              </ReplyButton>
              {pickTz ? (
                <div className="chat-card w-full max-w-sm">
                  <label htmlFor="chat-tz" className="mb-1 block text-sm font-semibold text-slate-800">
                    My time zone
                  </label>
                  <select
                    id="chat-tz"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                    value={about.timezone}
                    onChange={(e) => setAbout('timezone', e.target.value)}
                  >
                    {zones.map((z) => (
                      <option key={z} value={z}>
                        {tzName(z)}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-600">Press Send when it's right.</p>
                </div>
              ) : (
                <ReplyButton role="button" icon="MapPin" selected={false} onSelect={() => setPickTz(true)}>
                  No, let me pick
                </ReplyButton>
              )}
            </div>
          )
        case 'hoursStart':
        case 'hoursEnd':
          return <p className="chat-hint">Type the time in the box below, with AM or PM</p>
        default:
          return <p className="chat-hint">Type in the box below</p>
      }
    }
    if (question) return <QuestionReplies q={question.q} answer={answer} onChange={change} />
    return (
      <div className="flex flex-col items-center gap-2">
        <ReplyButton
          role="button"
          icon="Sparkles"
          selected={false}
          onSelect={() => {
            playSound('open')
            onFinish()
          }}
        >
          See my guide
        </ReplyButton>
      </div>
    )
  }

  // ----- Title, status bar and history -----

  const level = question ? LEVEL_BY_ID[question.level] : null
  const aboutIndex = cur.kind === 'about' ? ABOUT_STEPS.indexOf(cur.step) + 1 : 0
  const answeredOverall = QUESTIONS.filter((x) => isAnswered(x, answers[x.id])).length
  const subtitle =
    cur.kind === 'welcome' ? 'Welcome' : cur.kind === 'about' ? 'About you' : level ? `Level ${level.number} of ${LEVELS.length}: ${level.funName}` : 'All done'
  const status = typing
    ? `${BOT} is typing…`
    : cur.kind === 'welcome'
      ? 'Welcome'
      : cur.kind === 'about'
        ? `About you · ${aboutIndex} of ${ABOUT_STEPS.length}`
        : question && level
          ? `Level ${level.number} of ${LEVELS.length} · Question ${question.index + 1} of ${question.total}`
          : 'All done'

  const placeholder =
    composeMode === 'none'
      ? cur.kind === 'about' && cur.step === 'timezone'
        ? 'Press Send when it looks right'
        : 'Tap a reply above'
      : typeToStart
        ? 'Type "let\'s go"'
        : cur.kind === 'about' && isTextField(cur.step)
          ? PLACEHOLDERS[cur.step]
          : isTimeStep
            ? 'Type a time with AM or PM, e.g. 9 AM'
            : composeMode === 'value' && question?.q.type === 'text'
              ? (question.q.placeholder ?? 'Type your answer…')
              : 'Pick a reply above, or type it in your own words…'

  return (
    <ChatShell
      subtitle={subtitle}
      logRef={logRef}
      toolbar={
        <>
          {canBack && <ToolButton icon="Undo2" label="Back" onClick={back} />}
          {question && (
            <ToolButton
              icon="Info"
              label="Why?"
              onClick={() => {
                if (!showWhy) playSound('receive')
                setShowWhy(!showWhy)
              }}
              pressed={showWhy}
            />
          )}
          {state.completedLevels.length > 0 && cur.kind !== 'done' && <ToolButton icon="Sparkles" label="My guide" onClick={onReview} />}
          <ToolButton icon="BookOpen" label="Research" onClick={onResearch} />
        </>
      }
      footer={
        <>
          <form
            className="chat-compose flex shrink-0 items-stretch gap-2 p-2 sm:p-3"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <div className="relative flex-1">
              <label htmlFor="chat-compose" className="sr-only">
                {composeMode === 'note' ? 'Or say it in your own words (optional, shown exactly as you write it)' : 'Message'}
              </label>
              <textarea
                ref={composeRef}
                id="chat-compose"
                rows={2}
                maxLength={composeMax}
                readOnly={composeMode === 'none'}
                autoComplete={cur.kind === 'about' && cur.step === 'name' ? 'name' : 'off'}
                value={composed}
                placeholder={placeholder}
                onChange={(e) => {
                  const v = e.target.value
                  if (composeMode === 'draft') {
                    setDraft(v)
                    if (retry) setRetry(null)
                  } else if (composeMode === 'value') {
                    window.clearTimeout(advanceTimer.current)
                    change({ value: v })
                  } else if (composeMode === 'note') {
                    window.clearTimeout(advanceTimer.current)
                    change({ text: v })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                className={`chat-input h-full w-full resize-none px-3 py-2 text-[15px] ${composeMode === 'none' ? 'bg-slate-50' : ''}`}
              />
              {composeMode === 'note' && composed.length > 0 && (
                <span className="pointer-events-none absolute right-2 bottom-1 text-[10px] text-slate-500">
                  {composed.length}/{composeMax}
                </span>
              )}
            </div>
            <div className="flex w-24">
              <button type="submit" disabled={!canSend} className="chat-send flex-1 rounded-lg px-3 text-sm font-bold">
                Send
              </button>
            </div>
          </form>
          <div className="chat-status flex shrink-0 items-center gap-3 px-3 py-1.5 text-[11px] text-slate-600">
            <span className="min-w-28 shrink-0">{status}</span>
            {cur.kind === 'about' && (
              <>
                <ProgressBar value={aboutIndex - 1} max={ABOUT_STEPS.length} label="About you progress" />
                <span className="shrink-0">About you</span>
              </>
            )}
            {(question || cur.kind === 'done') && (
              <>
                <ProgressBar value={answeredOverall} max={QUESTIONS.length} label={`${answeredOverall} of ${QUESTIONS.length} questions answered overall`} />
                <span className="shrink-0">
                  {answeredOverall}/{QUESTIONS.length} overall
                </span>
              </>
            )}
          </div>
        </>
      }
    >
      {pos > 0 && !editLevel && (
        <div>
          {welcome(false).map((m, i) => (
            <div key={i}>{m}</div>
          ))}
          <MeLine name={me} about={about}>
            {welcomeReply || "Let's go!"}
          </MeLine>
        </div>
      )}

      {SEQ.slice(historyFrom, pos).map((p, n) => {
        const i = historyFrom + n
        const r = reply(p)
        return (
          <div key={i}>
            {leadIn(i).map((m, k) => (
              <div key={k}>{m}</div>
            ))}
            <BotLine>
              <QuestionText q={p.kind === 'question' ? p.q : undefined} text={prompt(p)} />
            </BotLine>
            <MeLine name={me} about={about} muted={r.muted}>
              {r.text}
            </MeLine>
          </div>
        )
      })}

      <div ref={currentRef}>
        {currentMessages.slice(0, shown).map((m, i) => (
          <div key={i} className="anim-pop">
            {m}
          </div>
        ))}
        {showWhy && level && (
          <BotLine>
            <strong>Why I ask:</strong> {level.why}
          </BotLine>
        )}
        {retry && !typing && (
          <div className="anim-pop">
            <BotLine>{retry}</BotLine>
          </div>
        )}
        {typing ? (
          <TypingLine />
        ) : (
          <div className="chat-replies anim-pop">{replies()}</div>
        )}
      </div>
    </ChatShell>
  )
}
