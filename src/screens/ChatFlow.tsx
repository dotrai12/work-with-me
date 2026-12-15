import confetti from 'canvas-confetti'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AVATAR_ICONS } from '../config/avatars'
import { CHARACTERS, CHARACTER_BY_ID, PIP, type CharacterId } from '../config/characters'
import { ETHICS_NOTE, LEVELS, LEVEL_BY_ID, STRESS_NOTE } from '../config/levels'
import { QUESTIONS, WRITE_OWN_MAX } from '../config/questions'
import type { About, Answer, AppState, LevelId } from '../config/types'
import { BotLine, ChatShell, MeLine, ReplyButton, ToolButton, TypingLine, useReveal } from '../components/chat'
import { ContactList, NewMessageAlert, ThreadHeader, type ContactRow } from '../components/messenger'
import { ProgressBar, prefersReducedMotion } from '../components/ui'
import { Y2KIcon } from '../components/Y2KIcon'
import { describeAnswer, hasChoice, isAnswered } from '../lib/answers'
import { playSound, type SoundName } from '../lib/sounds'
import { formatHour, parseTime } from '../lib/time'
import { orList, readTimezone, timezones, tzCity, tzLabel } from '../lib/timezone'
import { BadgeCard, QuestionReplies, QuestionText, type Change } from './chat/replies'
import {
  ABOUT_STEPS,
  SEQ,
  endsStretch,
  firstOfLevel,
  firstOfThread,
  isHours,
  isTextField,
  opensLevel,
  rangeHalf,
  threadOf,
  type Pos,
  type TextField,
} from './chat/sequence'

const PLACEHOLDERS: Record<TextField, string> = {
  name: 'e.g. Sam Rivera',
  role: 'e.g. Product designer',
  team: 'e.g. Growth',
  pronouns: 'Or type your own, e.g. she/they',
}
const PRONOUNS = ['she/her', 'he/him', 'they/them', 'Prefer not to say']
const TZ_YES = "Yes, that's right"

const firstName = (about: About) => about.name.trim().split(/\s+/)[0] ?? ''

/** Where a visitor picks up: the first detail or question still to answer. */
function resumePoint({ about, answers }: AppState): number {
  if (!about.name.trim()) return 1
  const i = SEQ.findIndex((p) => p.kind === 'question' && p.part !== 'end' && !isAnswered(p.q, answers[p.q.id]))
  return i === -1 ? SEQ.length - 1 : i
}

/** After the last answer in a chat: how long until the next person's alert pops up, and until their chat opens. */
const ALERT_DELAY = 900
const OPEN_DELAY = 2600

/** The current question is the page heading. It doesn't take focus, so the chat box keeps the cursor. */
function Heading({ children }: { children: ReactNode }) {
  return <h1 className="chat-question">{children}</h1>
}

/**
 * The app as a messenger. Pip welcomes people and runs "About you", then hands over to a different character
 * for each level, each in their own chat. As a chat ends, the next person's "new message" alert pops up and
 * their chat opens. Finished chats stay in the list to read back or redo. `editLevel` opens one level's chat
 * (from the review screen) and hands back when that level is done.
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
  /** The furthest step reached: every chat up to here can be opened from the list. */
  const [furthest, setFurthest] = useState(() => Math.max(editLevel ? firstOfLevel(editLevel) : 0, hasProgress ? resumePoint(state) : 0))
  /** The chat on screen. It can differ from the chat the conversation is in, to read back an earlier one. */
  const [view, setView] = useState<CharacterId>(() => editLevel ?? 'pip')
  /** On a phone-sized screen: showing the chat list instead of a chat. */
  const [listOpen, setListOpen] = useState(false)
  const [unread, setUnread] = useState<CharacterId[]>([])
  /** Whose "new message" alert is showing. */
  const [alert, setAlert] = useState<CharacterId | null>(null)
  /** Redoing a finished level from its chat: where it starts, and where to go back to after. */
  const [redo, setRedo] = useState<{ from: number; back: number } | null>(null)
  // Decided once, so the welcome doesn't change mid-chat as details get saved.
  const [returning] = useState(hasProgress && !editLevel)
  const [welcomeReply, setWelcomeReply] = useState('')
  /** What was typed at each step, so going back shows it again. */
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [draft, setDraft] = useState('')
  /** What the person typed that couldn't be used, and the "try again" reply to it. */
  const [retry, setRetry] = useState<{ you: string; reply: string } | null>(null)
  /** The start of a time range, held until the end time is given. */
  const [rangeStart, setRangeStart] = useState<Record<string, number>>({})
  const [showWhy, setShowWhy] = useState(false)
  const [detectedTz] = useState(about.timezone)
  const zones = useMemo(() => timezones(detectedTz), [detectedTz])
  const logRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLDivElement>(null)
  const composeRef = useRef<HTMLTextAreaElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)
  const alertTimer = useRef<number | undefined>(undefined)
  const openTimer = useRef<number | undefined>(undefined)
  /** The chat whose alert is on its way. */
  const pending = useRef<CharacterId | null>(null)
  /** Steps whose messages have already been revealed once: coming back to them shows them straight away. */
  const revealed = useRef(new Set<number>())
  const reduced = prefersReducedMotion()

  const cur = SEQ[pos]
  const curThread = threadOf(cur)
  /** Whoever the conversation is with right now. */
  const speaker = CHARACTER_BY_ID[curThread]
  /** Whoever is on screen. */
  const who = CHARACTER_BY_ID[view]
  const viewing = view === curThread
  const me = about.name.trim() || 'Me'
  const name = firstName(about)
  const allDone = LEVELS.every((l) => state.completedLevels.includes(l.id))
  const completed = (id: CharacterId) => id !== 'pip' && state.completedLevels.includes(id)

  useEffect(
    () => () => {
      window.clearTimeout(advanceTimer.current)
      window.clearTimeout(alertTimer.current)
      window.clearTimeout(openTimer.current)
      confetti.reset()
    },
    [],
  )

  // ----- Which chats exist so far -----

  /** Where a chat's history stops: the current step in the live chat, otherwise as far as it got. */
  const threadEnd = (id: CharacterId) => {
    if (id === curThread) return pos
    if (completed(id)) return SEQ.findIndex((p, i) => threadOf(p) === id && endsStretch(i)) + 1
    return furthest
  }
  const reached = (id: CharacterId) => id === 'pip' || id === curThread || completed(id) || furthest > firstOfThread(id)

  // ----- What the characters say -----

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
            return `Your time zone looks like ${tzLabel(detectedTz)}. Is that right? Type "yes", or tell me your city.`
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
        return `That's all ${LEVELS.length} levels${name ? `, ${name}` : ''}! Everyone loved chatting with you. Your "how to work with me" guide is ready.`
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
          return { text: tzLabel(about.timezone), muted: false }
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

  /** Pip's welcome messages; the first is the heading while it's the current step. */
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
      <BotLine>{H(`Heyyy, I'm ${PIP.name}! Let's build your "how to work with me" page so your team stops guessing.`)}</BotLine>,
      <BotLine>
        First I'll get to know you a bit. Then {LEVELS.length} friends of mine will each message you about one thing, like focus or feedback. About 60
        quick taps, 8 to 12 minutes. Tap a reply or type your own, no wrong answers.
      </BotLine>,
      <BotLine>It all stays on your device unless you share it. Pinky promise.</BotLine>,
      <BotLine note>Quick note: {ETHICS_NOTE} Curious about the science? Tap Research up top.</BotLine>,
      <BotLine>Ready? Type "let's go" below and hit Send.</BotLine>,
    ]
  }

  /** A level's character says hello and what their level is about, before its first question. */
  const leadIn = (i: number): ReactNode[] => {
    if (!opensLevel(i)) return []
    const p = SEQ[i] as Extract<Pos, { kind: 'question' }>
    const level = LEVEL_BY_ID[p.level]
    const c = CHARACTER_BY_ID[p.level]
    const out = [
      <BotLine who={c}>{c.hello(name)}</BotLine>,
      <BotLine who={c}>
        Level {level.number} of {LEVELS.length}: <strong>{level.funName}</strong>. {level.blurb} {p.total} quick ones.
      </BotLine>,
    ]
    if (level.id === 'stress') out.push(<BotLine who={c} note>{STRESS_NOTE}</BotLine>)
    return out
  }

  /** Who comes after the stretch of a chat that ends at step i. */
  const nextAfter = (i: number) => CHARACTER_BY_ID[threadOf(SEQ[i + 1])]

  /** One chat's history: each question and the reply, then the badge and goodbye when it's done. */
  const history = (id: CharacterId): ReactNode[] => {
    const c = CHARACTER_BY_ID[id]
    const out: ReactNode[] = []
    if (id === 'pip' && !editLevel && (pos > 0 || curThread !== 'pip')) {
      out.push(
        <div key="welcome">
          {welcome(false).map((m, k) => (
            <div key={k}>{m}</div>
          ))}
          <MeLine name={me} about={about}>
            {welcomeReply || "Let's go!"}
          </MeLine>
        </div>,
      )
    }
    const end = threadEnd(id)
    for (let i = 1; i < end; i++) {
      const p = SEQ[i]
      if (threadOf(p) !== id) continue
      const r = reply(p)
      out.push(
        <div key={i}>
          {leadIn(i).map((m, k) => (
            <div key={k}>{m}</div>
          ))}
          <BotLine who={c}>
            <QuestionText q={p.kind === 'question' ? p.q : undefined} text={prompt(p)} />
          </BotLine>
          <MeLine name={me} about={about} muted={r.muted}>
            {r.text}
          </MeLine>
          {endsStretch(i) && (
            <div className="anim-pop">
              {p.kind === 'question' && completed(p.level) && <BadgeCard level={LEVEL_BY_ID[p.level]} answers={answers} />}
              <BotLine who={c}>{c.bye(nextAfter(i).name)}</BotLine>
            </div>
          )}
        </div>,
      )
    }
    return out
  }

  // The current step: its lead-in, then the question, revealed one message at a time while its chat is open.
  const currentMessages: ReactNode[] =
    cur.kind === 'welcome'
      ? welcome(true)
      : [
          ...leadIn(pos),
          <BotLine who={speaker}>
            <Heading>{prompt(cur)}</Heading>
            {cur.kind === 'question' && <QuestionText q={cur.q} text={null} />}
            {cur.kind === 'question' && cur.q.source && cur.part !== 'end' && (
              <span className="mt-1 block text-[11px] font-normal opacity-70">{cur.q.source}</span>
            )}
          </BotLine>,
        ]
  const { shown, typing: revealing } = useReveal(viewing ? pos : `away-${pos}`, viewing ? currentMessages.length : 0, revealed.current.has(pos))
  const typing = viewing && revealing
  useEffect(() => {
    if (viewing && !revealing) revealed.current.add(pos)
  }, [viewing, revealing, pos])

  // ----- The compose box -----

  const question = cur.kind === 'question' ? cur : null
  const isTimeStep = (cur.kind === 'about' && isHours(cur.step)) || question?.q.type === 'timerange'
  const answer: Answer = question ? (answers[question.q.id] && !answers[question.q.id].skipped ? answers[question.q.id] : {}) : {}
  const ownTextQuestion = question && question.q.type === 'text'
  /** Where the compose box writes: a typed draft, the short-text answer, or the "in my own words" note. */
  const composeMode: 'draft' | 'value' | 'note' | 'none' =
    typeToStart || (cur.kind === 'about' && cur.step !== 'avatar') || isTimeStep
      ? 'draft'
      : ownTextQuestion
        ? 'value'
        : question
          ? 'note'
          : 'none'
  const composed = composeMode === 'draft' ? draft : composeMode === 'value' ? (answer.value ?? '') : composeMode === 'note' ? (answer.text ?? '') : ''
  const composeMax = composeMode === 'value' && question?.q.type === 'text' ? question.q.maxLength : composeMode === 'note' ? WRITE_OWN_MAX : 60

  const canSend =
    viewing &&
    !typing &&
    (composeMode === 'draft'
      ? draft.trim().length > 0
      : question
        ? hasChoice(question.q, answer) || !!answer.text?.trim() || question.q.type === 'rank'
        : false)

  // Keep the cursor in the chat box: once the character has finished typing, put it back (mouse and trackpad
  // only, so phones don't pop the keyboard up at every step).
  useEffect(() => {
    if (!viewing || typing || composeMode === 'none') return
    if (window.matchMedia?.('(pointer: fine)').matches) composeRef.current?.focus({ preventScroll: true })
  }, [viewing, typing, pos, composeMode])

  useLayoutEffect(() => {
    const log = logRef.current
    if (!log) return
    if (!viewing || typing || cur.kind === 'welcome') log.scrollTop = log.scrollHeight
    else if (currentRef.current) log.scrollTop = Math.max(0, currentRef.current.offsetTop - 12)
  }, [viewing, view, listOpen, typing, shown, showWhy, retry, pos, cur.kind])

  // ----- Opening chats -----

  /** Opens a chat and marks it read. */
  const openThread = (id: CharacterId) => {
    window.clearTimeout(openTimer.current)
    if (pending.current === id) {
      window.clearTimeout(alertTimer.current)
      pending.current = null
    }
    setAlert((a) => (a === id ? null : a))
    setUnread((u) => u.filter((x) => x !== id))
    setView(id)
    setListOpen(false)
  }

  /** The conversation has moved on to someone else: their alert pops up, then their chat opens. */
  const handOff = (to: CharacterId) => {
    window.clearTimeout(alertTimer.current)
    window.clearTimeout(openTimer.current)
    pending.current = to
    setUnread((u) => (u.includes(to) ? u : [...u, to]))
    alertTimer.current = window.setTimeout(
      () => {
        pending.current = null
        setAlert(to)
        playSound('notify')
      },
      reduced ? 150 : ALERT_DELAY,
    )
    openTimer.current = window.setTimeout(() => openThread(to), reduced ? 1600 : OPEN_DELAY)
  }

  // ----- Moving through the conversation -----

  /**
   * Moves to step n. Moving forward plays the "send" sound unless another is given; going back is quiet.
   * Moving forward into someone else's chat hands over to them; otherwise their chat just opens.
   */
  const goTo = (n: number, sound: SoundName | null = n > pos ? 'send' : null, announce = n > pos) => {
    window.clearTimeout(advanceTimer.current)
    if (sound) playSound(sound)
    setDrafts((d) => ({ ...d, [pos]: draft }))
    const p = SEQ[n]
    let nextDraft = drafts[n]
    if (nextDraft === undefined) {
      if (p.kind === 'about' && isTextField(p.step)) nextDraft = about[p.step]
      else if (p.kind === 'question' && p.q.type === 'timerange' && p.part) {
        const h = p.part === 'start' ? (rangeStart[p.q.id] ?? rangeHalf(answers[p.q.id], 'start')) : rangeHalf(answers[p.q.id], 'end')
        nextDraft = h === undefined ? '' : formatHour(h)
      } else nextDraft = ''
    }
    setDraft(nextDraft)
    setRetry(null)
    setShowWhy(false)
    setPos(n)
    setFurthest((f) => Math.max(f, n))
    const to = threadOf(p)
    if (to !== curThread) {
      if (announce) handOff(to)
      else openThread(to)
    }
  }

  /** On to the next step; finishing a level's last question clears the level. */
  const next = (sound?: SoundName) => {
    if (cur.kind === 'question' && endsStretch(pos)) {
      onCompleteLevel(cur.level)
      playSound('levelUp')
      void confetti({ particleCount: 110, spread: 75, origin: { y: 0.35 }, disableForReducedMotion: true })
      if (redo) {
        setRedo(null)
        goTo(redo.back, null, false)
        return
      }
      if (editLevel) {
        onEditDone()
        return
      }
      goTo(pos + 1, null)
      return
    }
    goTo(pos + 1, sound)
  }

  /** Show the tapped reply as selected for a moment, then move on. */
  const nextSoon = () => {
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => next(), reduced ? 120 : 380)
  }

  /** Redo a finished level from its chat, then come back to where the conversation was. */
  const redoLevel = (level: LevelId) => {
    playSound('open')
    const from = firstOfLevel(level)
    setRedo({ from, back: pos })
    goTo(from, null, false)
  }

  const setAbout = <K extends keyof About>(k: K, v: About[K]) => onAbout({ ...about, [k]: v })

  /** Shows what was typed, and says why it couldn't be used, as the current character. */
  const askAgain = (reply: string) => {
    setRetry({ you: draft.trim(), reply })
    playSound('receive')
  }

  /** Reads a typed time, or asks again. End times may be midnight (12 AM), read as the end of the day. */
  const readTime = (asEnd: boolean, after?: number): number | null => {
    const t = parseTime(draft)
    if (!t.ok) {
      askAgain(
        t.reason === 'ampm'
          ? `Is that ${draft.trim()} AM or PM? Try something like "${draft.trim()} AM".`
          : `Hmm, I couldn't read that time. Try something like "9 AM" or "5:30 PM".`,
      )
      return null
    }
    const h = asEnd && t.hour === 0 ? 24 : t.hour
    if (after !== undefined && h <= after) {
      askAgain(`That's not after ${formatHour(after)}. When does it end? Add AM or PM.`)
      return null
    }
    return h
  }

  /** Reads a typed time zone answer: yes, no, or a place. Returns false and asks again if it can't use it. */
  const readZone = (): boolean => {
    const r = readTimezone(draft, zones)
    if (r.kind === 'yes') {
      setAbout('timezone', detectedTz)
      return true
    }
    if (r.kind === 'zone') {
      setAbout('timezone', r.zone)
      return true
    }
    if (r.kind === 'no') {
      setDraft('')
      askAgain('No problem! Which city are you in? e.g. Colombo, Mumbai or London')
    } else if (r.kind === 'many') {
      setDraft('')
      askAgain(`Which one: ${orList(r.zones.map(tzCity))}? Type the city.`)
    } else {
      askAgain(`Hmm, I couldn't find "${draft.trim()}". Try a big city near you, e.g. Mumbai or Colombo.`)
    }
    return false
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
      if (cur.step === 'timezone' && !readZone()) return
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

  const backFrom = redo?.from ?? historyFrom
  const canBack = viewing && pos > backFrom
  const back = () => goTo(pos - 1)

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
              goTo(resumePoint(state), 'open')
            }}
          >
            {allDone ? 'Open my guide' : 'Continue where I left off'}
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
            <>
              <p className="chat-hint">Type in the box below, or tap</p>
              <ReplyButton
                chip
                role="button"
                selected={draft === TZ_YES}
                onSelect={() => {
                  setDraft(TZ_YES)
                  setRetry(null)
                  setAbout('timezone', detectedTz)
                  nextSoon()
                }}
              >
                {TZ_YES}
              </ReplyButton>
            </>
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

  // ----- The chat list -----

  /** The last thing said in a chat that isn't the live one. */
  const lastLine = (id: CharacterId): string => {
    let i = threadEnd(id) - 1
    while (i >= 1 && threadOf(SEQ[i]) !== id) i--
    if (i < 1) return id === 'pip' ? 'Welcome!' : 'Say hi!'
    if (endsStretch(i)) return CHARACTER_BY_ID[id].bye(nextAfter(i).name)
    return `You: ${reply(SEQ[i]).text}`
  }

  /** Only the people who have messaged so far: the next one joins as the current chat ends. */
  const rows: ContactRow[] = CHARACTERS.filter((c) => reached(c.id)).map((c) => {
    const level = c.level ? LEVEL_BY_ID[c.level] : null
    const live = c.id === curThread
    const isUnread = unread.includes(c.id)
    const preview =
      live && isUnread
        ? c.id === 'pip'
          ? prompt(cur)
          : c.hello(name)
        : live
          ? typing
            ? 'typing…'
            : cur.kind === 'welcome'
              ? 'Welcome!'
              : prompt(cur)
          : lastLine(c.id)
    return {
      who: c,
      label: level ? `Level ${level.number} · ${level.funName}` : 'Your host · About you',
      preview,
      done: completed(c.id),
      unread: isUnread,
      live,
    }
  })

  // ----- Title, status bar and footer -----

  const viewLevel = who.level ? LEVEL_BY_ID[who.level] : null
  const aboutIndex = cur.kind === 'about' ? ABOUT_STEPS.indexOf(cur.step) + 1 : 0
  const answeredOverall = QUESTIONS.filter((x) => isAnswered(x, answers[x.id])).length
  const subtitle = `${who.name} · ${viewLevel ? `Level ${viewLevel.number}: ${viewLevel.funName}` : viewing && cur.kind === 'done' ? 'All done' : viewing && cur.kind === 'welcome' ? 'Welcome' : 'About you'}`
  const status = !viewing
    ? `Reading your chat with ${who.name}`
    : typing
      ? `${speaker.name} is typing…`
      : cur.kind === 'welcome'
        ? 'Welcome'
        : cur.kind === 'about'
          ? `About you · ${aboutIndex} of ${ABOUT_STEPS.length}`
          : question
            ? `Level ${LEVEL_BY_ID[question.level].number} of ${LEVELS.length} · Question ${question.index + 1} of ${question.total}`
            : 'All done'

  const placeholder =
    composeMode === 'none'
      ? 'Tap a reply above'
      : typeToStart
        ? 'Type "let\'s go"'
        : cur.kind === 'about' && cur.step === 'timezone'
          ? 'Type "yes", or your city, e.g. Colombo'
          : cur.kind === 'about' && isTextField(cur.step)
            ? PLACEHOLDERS[cur.step]
            : isTimeStep
              ? 'Type a time with AM or PM, e.g. 9 AM'
              : composeMode === 'value' && question?.q.type === 'text'
                ? (question.q.placeholder ?? 'Type your answer…')
                : 'Pick a reply above, or type it in your own words…'

  const compose = (
    <form
      className="chat-compose flex shrink-0 items-stretch gap-2 p-2 sm:p-3"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <div className="relative flex-1">
        <label htmlFor="chat-compose" className="sr-only">
          {composeMode === 'note' ? 'Or say it in your own words (optional, shown exactly as you write it)' : `Message ${speaker.name}`}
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
            if (composeMode === 'draft') setDraft(v)
            else if (composeMode === 'value') {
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
  )

  /** Instead of the chat box, in a chat that isn't the live one. */
  const readOnlyBar = (
    <div className="chat-readonly flex shrink-0 flex-wrap items-center justify-center gap-2 p-2 text-center sm:p-3">
      <p className="w-full text-[12px] text-slate-700">
        {completed(view)
          ? `You finished this chat with ${who.name}.`
          : view === 'pip'
            ? `${PIP.name} will message you again when the levels are done.`
            : `You'll pick this chat up again soon.`}
      </p>
      {who.level && completed(view) && !redo && (
        <ReplyButton role="button" icon="Pencil" selected={false} onSelect={() => redoLevel(who.level!)}>
          Change my answers
        </ReplyButton>
      )}
      <ReplyButton
        role="button"
        icon="MessageCircle"
        selected={false}
        onSelect={() => {
          playSound('tap')
          openThread(curThread)
        }}
      >
        Back to {speaker.name}
      </ReplyButton>
    </div>
  )

  return (
    <>
      <ChatShell
        subtitle={subtitle}
        listOpen={listOpen}
        sidebar={
          <ContactList
            rows={rows}
            open={view}
            onOpen={(id) => {
              playSound('tap')
              openThread(id)
            }}
          />
        }
        header={
          <ThreadHeader
            who={who}
            line={typing ? 'typing…' : who.status}
            unreadElsewhere={unread.filter((id) => id !== view).length}
            onList={() => setListOpen(true)}
          />
        }
        logRef={logRef}
        logLabel={`Chat with ${who.name}`}
        toolbar={
          <>
            {canBack && <ToolButton icon="Undo2" label="Back" onClick={back} />}
            {viewing && question && (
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
            {viewing ? compose : readOnlyBar}
            <div className="chat-status flex shrink-0 items-center gap-3 px-3 py-1.5 text-[11px] text-slate-600">
              <span className="min-w-28 shrink-0 truncate">{status}</span>
              {viewing && cur.kind === 'about' && (
                <>
                  <ProgressBar value={aboutIndex - 1} max={ABOUT_STEPS.length} label="About you progress" />
                  <span className="shrink-0">About you</span>
                </>
              )}
              {(!viewing || question || cur.kind === 'done') && (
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
        {history(view)}

        {viewing && (
          <div ref={currentRef}>
            {currentMessages.slice(0, shown).map((m, i) => (
              <div key={i} className="anim-pop">
                {m}
              </div>
            ))}
            {showWhy && question && (
              <BotLine who={speaker}>
                <strong>Why I ask:</strong> {LEVEL_BY_ID[question.level].why}
              </BotLine>
            )}
            {retry && !typing && (
              <div key={`${retry.you}|${retry.reply}`} className="anim-pop">
                <MeLine name={me} about={about}>
                  {retry.you}
                </MeLine>
                <BotLine who={speaker}>{retry.reply}</BotLine>
              </div>
            )}
            {typing ? <TypingLine who={speaker} /> : <div className="chat-replies anim-pop">{replies()}</div>}
          </div>
        )}
      </ChatShell>
      <NewMessageAlert
        who={alert ? CHARACTER_BY_ID[alert] : null}
        preview={alert === 'pip' ? prompt(SEQ[SEQ.length - 1]) : alert ? CHARACTER_BY_ID[alert].hello(name) : ''}
        onOpen={() => {
          if (!alert) return
          playSound('tap')
          openThread(alert)
        }}
      />
    </>
  )
}
