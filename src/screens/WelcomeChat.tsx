import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AVATAR_ICONS } from '../config/avatars'
import { ETHICS_NOTE } from '../config/levels'
import type { About } from '../config/types'
import { BOT, BotLine, ChatShell, MeLine, ReplyButton, ToolButton, TypingLine, useReveal } from '../components/chat'
import { TimeRangeInput } from '../components/inputs'
import { ProgressBar, ScreenHeading, prefersReducedMotion } from '../components/ui'
import { Y2KIcon } from '../components/Y2KIcon'
import { playSound, type SoundName } from '../lib/sounds'
import { formatRange } from '../lib/time'

type TextField = 'name' | 'role' | 'team' | 'pronouns'
type Step = 'welcome' | TextField | 'avatar' | 'timezone' | 'hours' | 'ready'

const STEPS: Step[] = ['welcome', 'name', 'avatar', 'role', 'team', 'pronouns', 'timezone', 'hours', 'ready']
const ABOUT_COUNT = STEPS.length - 2
const TEXT_FIELDS: TextField[] = ['name', 'role', 'team', 'pronouns']
const isTextStep = (s: Step): s is TextField => (TEXT_FIELDS as Step[]).includes(s)

const PLACEHOLDERS: Record<TextField, string> = {
  name: 'e.g. Sam Rivera',
  role: 'e.g. Product designer',
  team: 'e.g. Growth',
  pronouns: 'Or type your own, e.g. she/they',
}

const PRONOUNS = ['she/her', 'he/him', 'they/them']

function timezones(current: string): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []
    return list.includes(current) ? list : [current, ...list]
  } catch {
    return [current]
  }
}

/** The current bot message is the screen heading, so screen readers start there. */
function Heading({ children }: { children: ReactNode }) {
  return <ScreenHeading className="chat-question">{children}</ScreenHeading>
}

const tzName = (z: string) => z.replace(/_/g, ' ')
const firstName = (about: About) => about.name.trim().split(/\s+/)[0] ?? ''

/**
 * The opening of the app as a chat with Pip: a welcome, then the "About you" details one at a time.
 * startAt "about" skips the welcome, for editing these details from the level map.
 */
export function WelcomeChat({
  startAt,
  about,
  onChange,
  hasProgress,
  allDone,
  onContinue,
  onStartFresh,
  onDone,
  onExit,
  onResearch,
}: {
  startAt: 'welcome' | 'about'
  about: About
  onChange: (a: About) => void
  hasProgress: boolean
  allDone: boolean
  onContinue: () => void
  /** Clears saved answers (after confirming); returns false if the person cancelled. */
  onStartFresh: () => boolean
  onDone: () => void
  onExit: () => void
  onResearch: () => void
}) {
  const first = startAt === 'welcome' ? 0 : 1
  const [step, setStep] = useState(first)
  // Decided once, so the welcome doesn't change mid-chat as details get saved.
  const [returning, setReturning] = useState(hasProgress)
  const [welcomeReply, setWelcomeReply] = useState('')
  const [draft, setDraft] = useState(() => (isTextStep(STEPS[first]) ? about[STEPS[first] as TextField] : ''))
  const [pickTz, setPickTz] = useState(false)
  // The zone the device reported, so the question doesn't change while they pick another.
  const [detectedTz] = useState(about.timezone)
  const zones = useMemo(() => timezones(about.timezone), [about.timezone])
  const logRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLDivElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)
  const current = STEPS[step]
  // The welcome is a few messages in a row; every other step is one question.
  const { shown, typing } = useReveal(step, current === 'welcome' ? (returning ? 2 : 5) : 1)
  /** A first visit starts when the person types a reply (any words will do) instead of tapping a button. */
  const typeToStart = current === 'welcome' && !returning
  const typeable = isTextStep(current) || typeToStart
  const inputRef = useRef<HTMLInputElement>(null)
  // Once Pip asks them to type, put the cursor in the box (mouse and trackpad only, so phones don't pop the keyboard).
  useEffect(() => {
    if (typeToStart && !typing && window.matchMedia?.('(pointer: fine)').matches) inputRef.current?.focus()
  }, [typeToStart, typing])

  useLayoutEffect(() => {
    const log = logRef.current
    if (!log) return
    // The welcome is several messages; show its end so the reply button is always in view.
    if (typing || current === 'welcome') log.scrollTop = log.scrollHeight
    else if (currentRef.current) log.scrollTop = Math.max(0, currentRef.current.offsetTop - 12)
  }, [typing, shown, pickTz, current])

  /** Moving forward plays the "send" sound unless another is given; going back is quiet. */
  const goTo = (n: number, sound: SoundName | null = n > step ? 'send' : null) => {
    window.clearTimeout(advanceTimer.current)
    if (sound) playSound(sound)
    const s = STEPS[n]
    setDraft(isTextStep(s) ? about[s] : '')
    setPickTz(false)
    setStep(n)
  }
  const next = (sound?: SoundName) => goTo(step + 1, sound)
  /** Show the tapped reply as selected for a moment, then move on. */
  const nextSoon = () => {
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => next(), prefersReducedMotion() ? 120 : 380)
  }
  const set = <K extends keyof About>(k: K, v: About[K]) => onChange({ ...about, [k]: v })

  const send = () => {
    if (typeToStart) {
      onStartFresh()
      setWelcomeReply(draft.trim())
      goTo(1)
      setDraft('')
      return
    }
    if (isTextStep(current)) set(current, draft.trim())
    next()
  }
  const skip = () => {
    if (isTextStep(current)) set(current, '')
    next('skip')
  }
  const canSend = (typeable && draft.trim().length > 0) || current === 'timezone' || current === 'hours'
  const canSkip = current !== 'welcome' && current !== 'ready'
  const me = about.name.trim() || 'Me'

  /** What the bot says at each step. The current one is the screen heading. */
  const prompt = (s: Step): string => {
    const name = firstName(about)
    switch (s) {
      case 'welcome':
        return ''
      case 'name':
        return 'First things first: what should I call you?'
      case 'avatar':
        return `${name ? `Nice to meet you, ${name}! ` : ''}Pick an avatar for your profile.`
      case 'role':
        return "What's your role?"
      case 'team':
        return 'And which team are you on?'
      case 'pronouns':
        return 'Want to add pronouns? Totally optional.'
      case 'timezone':
        return `Your time zone looks like ${tzName(detectedTz)}. Is that right?`
      case 'hours':
        return 'Last one: what are your usual working hours?'
      case 'ready':
        return `All set${name ? `, ${name}` : ''}! Next up is the level map: 11 short levels you can play in any order. Your guide builds as you go.`
    }
  }

  /** The person's reply to a step that's done, for the conversation history. */
  const reply = (s: Step): { text: string; empty: boolean } => {
    switch (s) {
      case 'welcome':
        return { text: welcomeReply || "Let's go!", empty: false }
      case 'avatar': {
        const pick = about.avatar.kind === 'icon' ? AVATAR_ICONS.find((a) => a.name === about.avatar.value) : undefined
        return { text: pick ? `The ${pick.label.toLowerCase()} one` : 'Just my initials', empty: false }
      }
      case 'timezone':
        return { text: tzName(about.timezone), empty: false }
      case 'hours':
        return { text: formatRange(about.workHours), empty: false }
      case 'ready':
        return { text: '', empty: true }
      default:
        return about[s].trim() ? { text: about[s].trim(), empty: false } : { text: 'Skip', empty: true }
    }
  }

  /** The welcome messages, in order; the first is the heading while it's the current step. */
  const welcome = (heading: boolean): ReactNode[] => {
    const H = (text: ReactNode) => (heading ? <Heading>{text}</Heading> : text)
    if (returning) {
      return [
        <BotLine>
          {H(
            `Welcome back${firstName(about) ? `, ${firstName(about)}` : ''}! ${allDone ? 'Your guide is ready whenever you are.' : 'Want to pick up where you left off?'}`,
          )}
        </BotLine>,
        <BotLine note>
          Quick note: {ETHICS_NOTE}
        </BotLine>,
      ]
    }
    return [
      <BotLine>
        {H(`Heyyy, I'm ${BOT}! Let's build your "how to work with me" page so your team stops guessing.`)}
      </BotLine>,
      <BotLine>
        11 levels, about 60 quick taps, 8 to 12 minutes. Skip anything, type your own, no wrong answers.
      </BotLine>,
      <BotLine>
        It all stays on your device unless you share it. Pinky promise.
      </BotLine>,
      <BotLine note>
        Quick note: {ETHICS_NOTE} Curious about the science? Tap Research up top.
      </BotLine>,
      <BotLine>Ready? Type "let's go" below and hit Send.</BotLine>,
    ]
  }

  /** Reply options for the current step. */
  const replies = (): ReactNode => {
    switch (current) {
      case 'welcome':
        return (
          <div className="flex flex-col items-end gap-2">
            {returning ? (
              <>
                <ReplyButton role="button" icon={allDone ? 'Sparkles' : 'Rocket'} selected={false} onSelect={onContinue}>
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
                    goTo(1, 'open')
                    setDraft('') // the saved details were just cleared
                  }}
                >
                  Start over
                </ReplyButton>
              </>
            ) : (
              <p className="chat-hint">Type in the box below</p>
            )}
          </div>
        )
      case 'avatar':
        return (
          <div role="radiogroup" aria-label="Avatar" className="flex flex-col items-end gap-2">
            <div className="flex max-w-sm flex-wrap justify-end gap-1.5">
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
                      set('avatar', { kind: 'icon', value: icon })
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
                set('avatar', { kind: 'initials', value: '' })
                nextSoon()
              }}
            >
              Just my initials
            </ReplyButton>
          </div>
        )
      case 'pronouns':
        return (
          <div role="radiogroup" aria-label="Pronouns" className="flex flex-wrap justify-end gap-2">
            {PRONOUNS.map((p) => (
              <ReplyButton
                key={p}
                selected={about.pronouns === p}
                onSelect={() => {
                  set('pronouns', p)
                  setDraft(p)
                  nextSoon()
                }}
              >
                {p}
              </ReplyButton>
            ))}
          </div>
        )
      case 'timezone':
        return (
          <div className="flex flex-col items-end gap-2">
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
                  onChange={(e) => set('timezone', e.target.value)}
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
      case 'hours':
        return (
          <div className="chat-card">
            <TimeRangeInput label="Usual working hours" value={about.workHours} onChange={(v) => set('workHours', v)} />
          </div>
        )
      case 'ready':
        return (
          <div className="flex flex-col items-end gap-2">
            <ReplyButton
              role="button"
              icon="Map"
              selected={false}
              onSelect={() => {
                playSound('open')
                onDone()
              }}
            >
              To the level map
            </ReplyButton>
          </div>
        )
      default:
        return <p className="chat-hint">Type in the box below, or skip</p>
    }
  }

  const hint: Partial<Record<Step, string>> = { avatar: 'Tap one', pronouns: 'Tap one, or type your own below', hours: 'Drag the ends, then press Send' }
  const aboutIndex = Math.min(Math.max(step, 1), ABOUT_COUNT)

  return (
    <ChatShell
      subtitle={current === 'welcome' ? 'Welcome' : 'About you'}
      logRef={logRef}
      toolbar={
        <>
          {(step > first || startAt === 'about') && (
            <ToolButton icon="Undo2" label="Back" onClick={() => (step > first ? goTo(step - 1) : onExit())} />
          )}
          <ToolButton icon="BookOpen" label="Research" onClick={onResearch} />
        </>
      }
      footer={
        <>
          <form
            className="chat-compose flex shrink-0 items-stretch gap-2 p-2 sm:p-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (canSend) send()
            }}
          >
            <div className="relative flex-1">
              <label htmlFor="welcome-compose" className="sr-only">
                {isTextStep(current) ? `Your ${current}` : 'Message'}
              </label>
              <input
                id="welcome-compose"
                type="text"
                maxLength={60}
                autoComplete={current === 'name' ? 'name' : 'off'}
                ref={inputRef}
                disabled={!typeable}
                value={typeable ? draft : ''}
                placeholder={
                  typeToStart
                    ? 'Type "let\'s go"'
                    : isTextStep(current)
                      ? PLACEHOLDERS[current]
                      : current === 'timezone' || current === 'hours'
                        ? 'Press Send when it looks right'
                        : 'Tap a reply above'
                }
                onChange={(e) => setDraft(e.target.value)}
                className="chat-input h-full w-full px-3 py-2 disabled:bg-slate-50"
              />
            </div>
            <div className="flex w-24 flex-col gap-1.5">
              <button type="submit" disabled={!canSend} className="chat-send flex-1 rounded-lg px-3 text-sm font-bold">
                Send
              </button>
              {canSkip && (
                <button type="button" onClick={skip} className="chat-skip min-h-9 rounded-lg px-3 text-xs font-semibold">
                  Skip
                </button>
              )}
            </div>
          </form>
          <div className="chat-status flex shrink-0 items-center gap-3 px-3 py-1.5 text-[11px] text-slate-600">
            <span className="min-w-28 shrink-0" aria-live="polite">
              {typing ? `${BOT} is typing…` : current === 'welcome' ? 'Welcome' : current === 'ready' ? 'All set' : `About you · ${aboutIndex} of ${ABOUT_COUNT}`}
            </span>
            {current !== 'welcome' && (
              <>
                <ProgressBar value={current === 'ready' ? ABOUT_COUNT : aboutIndex - 1} max={ABOUT_COUNT} label="About you progress" />
                <span className="shrink-0">About you</span>
              </>
            )}
          </div>
        </>
      }
    >
      {STEPS.slice(first, step).map((s) => {
        const r = reply(s)
        return (
          <div key={s}>
            {s === 'welcome' ? welcome(false).map((m, i) => <div key={i}>{m}</div>) : <BotLine>{prompt(s)}</BotLine>}
            <MeLine name={me} about={about} muted={r.empty}>
              {r.text}
            </MeLine>
          </div>
        )
      })}

      <div ref={currentRef}>
        {(current === 'welcome'
          ? welcome(true)
          : [
              <BotLine>
                <Heading>{prompt(current)}</Heading>
              </BotLine>,
            ]
        )
          .slice(0, shown)
          .map((m, i) => (
            <div key={i} className="anim-pop">
              {m}
            </div>
          ))}
        {typing ? (
          <TypingLine />
        ) : (
          <div className="chat-replies anim-pop">
            {hint[current] && <p className="chat-hint">{hint[current]}</p>}
            {replies()}
          </div>
        )}
      </div>
    </ChatShell>
  )
}
