import { useEffect, useState } from 'react'
import { BOT } from '../components/chat'
import { prefersReducedMotion, ScreenHeading } from '../components/ui'
import { Y2KIcon } from '../components/Y2KIcon'
import { playSound } from '../lib/sounds'

/**
 * The very first thing on screen: a "new message" alert from the bot pops in, and tapping it opens the chat.
 * For someone with saved answers it also offers to start over, which is the only place that option lives.
 */
export function MessagePing({ preview, onOpen, onStartOver }: { preview: string; onOpen: () => void; onStartOver?: () => void }) {
  const reduced = prefersReducedMotion()
  const [shown, setShown] = useState(reduced)
  useEffect(() => {
    if (reduced) return
    const t = window.setTimeout(() => setShown(true), 700)
    return () => window.clearTimeout(t)
  }, [reduced])

  const open = () => {
    playSound('open')
    onOpen()
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
      <ScreenHeading className="sr-only">New message from {BOT}</ScreenHeading>
      {shown && (
        <div className="ping-window w-full max-w-sm">
          <button type="button" onClick={open} className="ping-open block w-full text-left" aria-label={`New message from ${BOT}: ${preview} Tap to open.`}>
            <span className="chat-titlebar flex h-8 items-center gap-2 px-3 text-sm font-bold text-white">
              <Y2KIcon name="Smile" size={20} tone="silver" className="rounded-full!" />
              <span className="truncate">
                {BOT} &lt;3 <span className="font-normal opacity-90">· 1 new message</span>
              </span>
              <span className="chat-winbtn ml-auto" aria-hidden="true">
                ✕
              </span>
            </span>
            <span className="flex items-start gap-3 px-4 pt-4 pb-3">
              <span className="relative shrink-0">
                <Y2KIcon name="Smile" size={40} tone="brand" />
                <span className="ping-badge" aria-hidden="true">
                  1
                </span>
              </span>
              <span className="min-w-0">
                <span className="chat-name chat-name-bot block">{BOT}:</span>
                <span className="chat-bubble chat-bubble-bot">{preview}</span>
              </span>
            </span>
            <span className={`chat-send mx-4 flex items-center justify-center rounded-lg text-sm font-bold ${onStartOver ? 'mb-2' : 'mb-4'}`}>
              Tap to open
            </span>
          </button>
          {onStartOver && (
            <div className="flex justify-center px-4 pb-3">
              <button type="button" onClick={onStartOver} className="ping-start-over">
                <Y2KIcon name="Undo2" size={22} />
                Start over
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
