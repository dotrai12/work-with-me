import { Check } from 'lucide-react'
import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import type { About } from '../config/types'
import { playSound, setSoundOn, useSoundOn } from '../lib/sounds'
import { Avatar, prefersReducedMotion } from './ui'
import { Y2KIcon } from './Y2KIcon'

/** The chat partner who guides people through the app. */
export const BOT = 'Pip'

/** The messenger window every chat screen sits in: title bar, toolbar, conversation and footer. */
export function ChatShell({
  subtitle,
  toolbar,
  logRef,
  children,
  footer,
}: {
  subtitle: ReactNode
  toolbar: ReactNode
  logRef: RefObject<HTMLDivElement | null>
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="flex h-dvh items-center justify-center sm:p-4 lg:p-8">
      <div className="chat-window flex h-full max-h-[960px] w-full max-w-2xl min-h-0 flex-col lg:max-w-3xl">
        <div className="chat-titlebar flex h-9 shrink-0 items-center gap-2 px-3 text-sm font-bold text-white">
          <Y2KIcon name="Smile" size={22} tone="silver" className="rounded-full!" />
          <span className="truncate">
            {BOT} &lt;3 <span className="font-normal opacity-90">· {subtitle}</span>
          </span>
          <span className="ml-auto flex gap-1" aria-hidden="true">
            <span className="chat-winbtn">–</span>
            <span className="chat-winbtn">▢</span>
            <span className="chat-winbtn">✕</span>
          </span>
        </div>
        <div className="chat-toolbar flex shrink-0 items-center gap-1 px-2 py-1">
          {toolbar}
          <SoundToggle />
        </div>
        <div ref={logRef} className="chat-log relative min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4" aria-label={`Chat with ${BOT}`}>
          {children}
        </div>
        {footer}
      </div>
    </div>
  )
}

export function ToolButton({ icon, label, onClick, pressed }: { icon: string; label: string; onClick: () => void; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`chat-tool flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-semibold text-slate-700 ${pressed ? 'is-pressed' : ''}`}
    >
      <Y2KIcon name={icon} size={22} />
      {label}
    </button>
  )
}

export function BotLine({ children, note }: { children: ReactNode; note?: boolean }) {
  return (
    <div className="chat-line">
      <Y2KIcon name="Smile" size={28} tone="brand" />
      <div className="min-w-0">
        <p className="chat-name chat-name-bot">{BOT}:</p>
        <div className={`chat-bubble chat-bubble-bot ${note ? 'chat-bubble-note' : ''}`}>{children}</div>
      </div>
    </div>
  )
}

export function MeLine({ name, about, muted, children }: { name: string; about: About; muted?: boolean; children: ReactNode }) {
  return (
    <div className="chat-line">
      <Avatar kind={about.avatar.kind} value={about.avatar.value} name={about.name} size={28} />
      <div className="min-w-0">
        <p className="chat-name chat-name-me">{name}:</p>
        <div className={`chat-bubble chat-bubble-me ${muted ? 'opacity-60' : ''}`}>{children}</div>
      </div>
    </div>
  )
}

export function TypingLine() {
  return (
    <BotLine>
      <span className="chat-typing" aria-label={`${BOT} is typing`}>
        <span />
        <span />
        <span />
      </span>
    </BotLine>
  )
}

/** Pause before the first message of a run, and between the ones after it. */
const FIRST_DELAY = 600
const NEXT_DELAY = 850

/**
 * Reveals a run of `count` bot messages one at a time, with the typing dots before each and a "ding"
 * as each one lands. Starts over whenever `key` changes. `shown` is how many to render so far.
 */
export function useReveal(key: unknown, count: number): { shown: number; typing: boolean } {
  const reduced = prefersReducedMotion()
  const [state, setState] = useState<{ key: unknown; shown: number }>(() => ({ key, shown: reduced ? count : 0 }))
  useEffect(() => {
    if (reduced) {
      setState({ key, shown: count })
      playSound('receive')
      return
    }
    setState({ key, shown: 0 })
    let n = 0
    let timer = 0
    const tick = () => {
      n += 1
      setState({ key, shown: n })
      playSound('receive')
      if (n < count) timer = window.setTimeout(tick, NEXT_DELAY)
    }
    timer = window.setTimeout(tick, FIRST_DELAY)
    return () => window.clearTimeout(timer)
  }, [key, count, reduced])
  // Until the effect catches up with a new key, show nothing new rather than flash the whole run.
  const shown = state.key === key ? Math.min(state.shown, count) : reduced ? count : 0
  return { shown, typing: shown < count }
}

/** Turns the chat sounds on or off; remembered on this device. */
export function SoundToggle() {
  const on = useSoundOn()
  return <ToolButton icon={on ? 'Volume2' : 'VolumeX'} label={on ? 'Sound on' : 'Sound off'} onClick={() => setSoundOn(!on)} />
}

/** A tappable reply bubble. */
export function ReplyButton({
  icon,
  selected,
  onSelect,
  children,
  role = 'radio',
}: {
  icon?: string
  selected: boolean
  onSelect: () => void
  children: ReactNode
  role?: 'radio' | 'button'
}) {
  return (
    <button
      type="button"
      role={role === 'radio' ? 'radio' : undefined}
      aria-checked={role === 'radio' ? selected : undefined}
      onClick={() => {
        // Picking an option clicks; reply buttons that move the chat on get the "send" sound instead.
        if (role === 'radio') playSound('tap')
        onSelect()
      }}
      className={`chat-reply ${selected ? 'is-selected' : ''}`}
    >
      {icon && <Y2KIcon name={icon} size={26} />}
      <span className="flex-1 text-left">{children}</span>
      {selected && <Check size={16} strokeWidth={3} aria-hidden="true" className="shrink-0" />}
    </button>
  )
}
