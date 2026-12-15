import { ChevronLeft } from 'lucide-react'
import type { Character, CharacterId } from '../config/characters'
import { CharacterAvatar, whoStyle } from './chat'

// The messenger around the chats: the list of people, the open chat's name bar, and the
// "new message" alert that slides in when the next person messages you.

export interface ContactRow {
  who: Character
  /** "Level 3 · Power Hours", or Pip's role. */
  label: string
  /** The last thing said. */
  preview: string
  done: boolean
  unread: boolean
  /** This is the chat the conversation is in right now. */
  live: boolean
}

/** The people you've chatted with so far. Someone new joins the list when they first message you. */
export function ContactList({ rows, open, onOpen }: { rows: ContactRow[]; open: CharacterId; onOpen: (id: CharacterId) => void }) {
  return (
    <nav aria-label="Chats" className="flex min-h-0 flex-1 flex-col">
      <div className="chat-contacts-head flex shrink-0 items-baseline justify-between gap-2 px-3 py-2">
        <h2 className="text-sm font-bold text-slate-900">Chats</h2>
        <span className="text-[11px] text-slate-600">{rows.length} online</span>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {rows.map((r) => (
          <li key={r.who.id} className="anim-pop">
            <button
              type="button"
              aria-current={open === r.who.id ? 'true' : undefined}
              onClick={() => onOpen(r.who.id)}
              className={`chat-contact ${open === r.who.id ? 'is-open' : ''}`}
              style={whoStyle(r.who)}
            >
              <span className="relative shrink-0">
                <CharacterAvatar who={r.who} size={40} />
                {r.unread && (
                  <span className="ping-badge" aria-hidden="true">
                    1
                  </span>
                )}
                <span className={`chat-presence ${r.live ? 'is-live' : ''}`} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1.5">
                  <span className={`truncate text-[14px] font-bold ${r.unread ? 'text-slate-900' : 'text-slate-800'}`}>{r.who.name}</span>
                  {r.done && <span className="chat-done-tag">Done</span>}
                </span>
                <span className="block truncate text-[11px] font-semibold text-slate-600">{r.label}</span>
                <span className={`block truncate text-[12px] ${r.unread ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                  {r.unread && <span className="sr-only">New message: </span>}
                  {r.preview}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** The open chat's name bar: who you're talking to, and what they're up to. */
export function ThreadHeader({
  who,
  line,
  unreadElsewhere,
  onList,
}: {
  who: Character
  line: string
  /** How many other chats have a new message, shown on the back arrow. */
  unreadElsewhere: number
  onList: () => void
}) {
  return (
    <div className="chat-thread-head flex shrink-0 items-center gap-2.5 px-2 py-2 sm:px-3" style={whoStyle(who)}>
      <button type="button" onClick={onList} className="chat-back inline-flex md:hidden" aria-label={`Back to chats${unreadElsewhere ? `, ${unreadElsewhere} new` : ''}`}>
        <ChevronLeft size={20} strokeWidth={2.5} aria-hidden="true" />
        <span className="text-[13px] font-bold">Chats</span>
        {unreadElsewhere > 0 && (
          <span className="chat-back-count" aria-hidden="true">
            {unreadElsewhere}
          </span>
        )}
      </button>
      <CharacterAvatar who={who} size={36} />
      <div className="min-w-0">
        <p className={`chat-name chat-name-bot ${who.color ? 'has-who' : ''} m-0 text-[13px]!`}>{who.name}</p>
        <p className="truncate text-[11px] text-slate-600">{line}</p>
      </div>
    </div>
  )
}

/**
 * The "new message" alert from the next person. It slides in at the top of the screen with a knock sound;
 * tapping it opens their chat (the chat also opens by itself shortly after).
 */
export function NewMessageAlert({ who, preview, onOpen }: { who: Character | null; preview: string; onOpen: () => void }) {
  return (
    <div className="chat-alert-wrap" role="status" aria-live="polite">
      {who && (
        <button type="button" onClick={onOpen} className="ping-window chat-alert w-full text-left" style={whoStyle(who)}>
          <span className="chat-titlebar flex h-7 items-center gap-2 px-3 text-[12px] font-bold text-white">
            <span className="truncate">
              {who.name} <span className="font-normal opacity-90">· 1 new message</span>
            </span>
          </span>
          <span className="flex items-start gap-3 px-3 pt-2.5 pb-3">
            <span className="relative shrink-0">
              <CharacterAvatar who={who} size={36} />
              <span className="ping-badge" aria-hidden="true">
                1
              </span>
            </span>
            <span className="min-w-0">
              <span className={`chat-name chat-name-bot block ${who.color ? 'has-who' : ''}`}>{who.name}:</span>
              <span className={`chat-bubble chat-bubble-bot line-clamp-2 ${who.color ? 'has-who' : ''}`}>{preview}</span>
              <span className="sr-only"> Tap to open the chat.</span>
            </span>
          </span>
        </button>
      )}
    </div>
  )
}
