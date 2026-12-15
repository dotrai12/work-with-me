import { Eye, EyeOff, Pencil, RotateCcw } from 'lucide-react'
import { forwardRef, type ReactNode } from 'react'
import { ETHICS_NOTE } from '../config/levels'
import type { CardId } from '../config/types'
import type { CardModel, DimensionRow, ProfileModel } from '../lib/profile'
import { tzLabel } from '../lib/timezone'
import { slug } from '../lib/exporting'
import { Avatar } from './ui'
import { Y2KIcon } from './Y2KIcon'

export interface CardControls {
  onToggleHidden: (id: CardId) => void
  onEdit: (id: CardId) => void
  onRetake: (id: CardId) => void
}

/** The – ▢ ✕ of a Y2K title bar. Only decoration: the report's windows don't open or close. */
function FakeButtons() {
  return (
    <span className="rpt-winbtns" aria-hidden="true">
      <span>–</span>
      <span>▢</span>
      <span>✕</span>
    </span>
  )
}

function Spectrum({ d }: { d: DimensionRow }) {
  if (d.ownWords) {
    return (
      <div className="mb-2">
        <div className="rpt-label">{d.name}</div>
        {d.ownWords.map((w, i) => (
          <p key={i} className="rpt-quote mt-0.5 whitespace-pre-wrap">
            “{w}”
          </p>
        ))}
      </div>
    )
  }
  const pos = d.score ?? 50
  return (
    <div className="spectrum mb-2" role="img" aria-label={`${d.name}: ${d.label}. Spectrum from ${d.poleA} to ${d.poleB}.`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="rpt-label">{d.name}</span>
        <span className="font-bold text-brand-800">{d.label}</span>
      </div>
      <div className="rpt-track relative my-1 h-2.5 rounded-full">
        <div className="absolute inset-y-0 left-1/3 w-px bg-white/80" />
        <div className="absolute inset-y-0 left-2/3 w-px bg-white/80" />
        <div className="rpt-thumb absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${Math.min(97, Math.max(3, pos))}%` }} />
      </div>
      <div className="spectrum-poles flex justify-between text-[10px] text-slate-600">
        <span>{d.poleA}</span>
        <span>{d.poleB}</span>
      </div>
    </div>
  )
}

function Chips({ items }: { items: { label: string; icon?: string }[] }) {
  return (
    <span className="chips inline-flex flex-wrap gap-1 align-middle">
      {items.map((it, i) => (
        <span key={i} className="chip rpt-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-slate-800">
          {it.icon && <Y2KIcon name={it.icon} size={16} className="chip-icon" />}
          <span className="whitespace-pre-wrap">{it.label}</span>
        </span>
      ))}
    </span>
  )
}

function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null
  return (
    <div className="mt-2 space-y-1">
      {notes.map((n, i) => (
        <p key={i} className="rpt-note whitespace-pre-wrap px-2 py-1 text-slate-800">
          <span className="rpt-label text-accent-700!">In my words: </span>
          <span className="italic">“{n}”</span>
        </p>
      ))}
    </div>
  )
}

function CardShell({
  id,
  title,
  icon,
  hidden,
  controls,
  children,
}: {
  id: CardId
  title: string
  icon: string
  hidden?: boolean
  controls?: CardControls
  children: ReactNode
}) {
  return (
    <section aria-label={title} className={`card rpt-window ${hidden ? 'is-hidden' : ''}`}>
      <h3 className="rpt-titlebar">
        <Y2KIcon name={icon} size={18} tone="silver" />
        <span className="truncate">{title}</span>
        {hidden && <span className="rpt-hidden-tag">Hidden</span>}
        <FakeButtons />
      </h3>
      <div className="rpt-window-body">
      {children}
      {controls && (
        <div className="no-print mt-3 flex flex-wrap gap-1 border-t border-brand-100 pt-2">
          <button
            type="button"
            onClick={() => controls.onToggleHidden(id)}
            aria-pressed={!hidden}
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-brand-800 hover:bg-brand-50"
          >
            {hidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
            {hidden ? 'Show on profile' : 'Hide'}
          </button>
          <button
            type="button"
            onClick={() => controls.onEdit(id)}
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>
          <button
            type="button"
            onClick={() => controls.onRetake(id)}
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw size={14} aria-hidden="true" /> Re-take
          </button>
        </div>
      )}
      </div>
    </section>
  )
}

function SectionCard({ card, controls }: { card: CardModel; controls?: CardControls }) {
  const empty = !card.dims.length && !card.tags.length && !card.notes.length
  return (
    <CardShell id={card.id} title={card.title} icon={card.level.icon} hidden={card.hidden} controls={controls}>
      {card.dims.map((d) => (
        <Spectrum key={d.code} d={d} />
      ))}
      {card.tags.length > 0 && (
        <dl className="space-y-1">
          {card.tags.map((t) => (
            <div key={t.label}>
              <dt className="rpt-dt">{t.label}: </dt>
              <dd className="inline">
                <Chips items={t.items} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <Notes notes={card.notes} />
      {empty && <p className="text-slate-500">Nothing answered here yet.</p>}
      {card.footnote && <p className="mt-2 text-[10px] text-slate-600">{card.footnote}</p>}
    </CardShell>
  )
}

interface Props {
  model: ProfileModel
  controls?: CardControls
  /** Link to make your own, shown in the footer. */
  appUrl: string
  date?: Date
}

export const ProfileDocument = forwardRef<HTMLDivElement, Props>(function ProfileDocument({ model, controls, appUrl, date = new Date() }, ref) {
  const a = model.about
  const sub = [a.role, a.team].filter(Boolean).join(' · ')
  const f = model.fun
  return (
    <article ref={ref} className="profile-doc rpt-doc mx-auto w-full max-w-[820px] text-slate-900">
      <div className="rpt-doc-titlebar" aria-hidden="true">
        <Y2KIcon name="Sparkles" size={18} tone="silver" />
        <span className="truncate">work_with_{slug(a.name || 'me')}.exe</span>
        <FakeButtons />
      </div>
      <div className="rpt-doc-body">
      <header className="rpt-header flex flex-col gap-4 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="rpt-avatar">
            <Avatar kind={a.avatar.kind} value={a.avatar.value} name={a.name} size={60} />
          </span>
          <div>
            <p className="rpt-kicker">♡ How to work with me ♡</p>
            <h2 className="rpt-name text-2xl font-extrabold leading-tight">{a.name || 'Me'}</h2>
            {sub && <p className="text-[13px] text-slate-700">{sub}</p>}
            {a.pronouns && <p className="text-[12px] text-slate-600">Pronouns: {a.pronouns}</p>}
          </div>
        </div>
        <dl className="rpt-hours grid flex-1 gap-x-4 gap-y-0.5 text-[12px] sm:ml-auto sm:max-w-[320px]">
          <div className="flex gap-1">
            <dt className="font-semibold text-slate-700">Time zone:</dt>
            <dd>{tzLabel(a.timezone)}</dd>
          </div>
          {model.workDays && (
            <div className="flex flex-wrap items-center gap-1">
              <dt className="sr-only">Work days:</dt>
              <dd>{model.workDays}</dd>
              {model.shortWeek && (
                <dd className="chip rpt-chip inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-800">{model.shortWeek}</dd>
              )}
            </div>
          )}
          {model.workHours && (
            <div className="flex gap-1">
              <dt className="shrink-0 font-semibold text-slate-700">Working hours:</dt>
              <dd>
                {model.workHours}
                {model.hoursNote && <span className="block italic text-slate-700">"{model.hoursNote}"</span>}
              </dd>
            </div>
          )}
          {model.outsideHours && (
            <div className="flex gap-1">
              <dt className="shrink-0 font-semibold text-slate-700">Outside my hours:</dt>
              <dd>{model.outsideHours}</dd>
            </div>
          )}
          {model.focusHours && (
            <div className="flex gap-1">
              <dt className="font-semibold text-slate-700">Focus hours:</dt>
              <dd>{model.focusHours}</dd>
            </div>
          )}
          {model.reachHours && (
            <div className="rpt-reach mt-1 flex items-center gap-1 px-2 py-1">
              <Y2KIcon name="Timer" size={16} tone="accent" />
              <dt className="font-semibold text-brand-900">Best hours to reach me:</dt>
              <dd className="font-semibold">{model.reachHours}</dd>
            </div>
          )}
        </dl>
      </header>

      {model.workStyle && (
        <p className="rpt-style mt-4 text-[15px]">
          <span className="rpt-kicker mr-1">My work style in one line:</span>
          <strong className="text-brand-900">{model.workStyle}.</strong>
        </p>
      )}

      {model.tips.length > 0 && (
        <section className="rpt-window rpt-tips mt-3" aria-label="Top tips for working with me">
          <h3 className="rpt-titlebar">
            <Y2KIcon name="Star" size={18} tone="silver" />
            <span className="truncate">
              My top {model.tips.length} tip{model.tips.length > 1 ? 's' : ''} for working with me
            </span>
            <FakeButtons />
          </h3>
          <ol className="tips rpt-window-body grid gap-1 sm:grid-cols-1">
            {model.tips.map((t, i) => (
              <li key={t.key} className="flex gap-2">
                <span className="rpt-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white">{i + 1}</span>
                <span>
                  <strong>{t.title}.</strong> {t.text}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="profile-columns mt-3">
        {model.cards.map((c) => (
          <SectionCard key={c.id} card={c} controls={controls} />
        ))}
        {f && (
          <CardShell id="fun" title="Fun corner" icon="PartyPopper" hidden={f.hidden} controls={controls}>
            {f.hobbies.length > 0 && (
              <div className="mb-1.5 flex flex-wrap gap-2" aria-label="Hobbies">
                {f.hobbies.map((h) => (
                  <span key={h.label} className="inline-flex flex-col items-center text-[10px] text-slate-700">
                    <Y2KIcon name={h.icon} size={30} className="mb-0.5" />
                    {h.label}
                  </span>
                ))}
              </div>
            )}
            <dl className="space-y-1">
              {f.thisOrThat.length > 0 && (
                <div>
                  <dt className="rpt-dt">This or that: </dt>
                  <dd className="inline">
                    <Chips items={f.thisOrThat} />
                  </dd>
                </div>
              )}
              {f.snack && (
                <div>
                  <dt className="rpt-dt">Go-to snack: </dt>
                  <dd className="inline">
                    <Chips items={[f.snack]} />
                  </dd>
                </div>
              )}
              {f.talent && (
                <div>
                  <dt className="rpt-dt">Hidden talent: </dt>
                  <dd className="inline">
                    <Chips items={[f.talent]} />
                  </dd>
                </div>
              )}
              {f.funFact && (
                <div>
                  <dt className="rpt-dt">Fun fact: </dt>
                  <dd className="inline whitespace-pre-wrap">{f.funFact}</dd>
                </div>
              )}
              {f.askMe && (
                <div>
                  <dt className="rpt-dt">Ask me about: </dt>
                  <dd className="inline whitespace-pre-wrap">{f.askMe}</dd>
                </div>
              )}
            </dl>
            <Notes notes={f.notes} />
          </CardShell>
        )}
      </div>

      <footer className="rpt-footer mt-2 pt-2 text-[10px] text-slate-600">
        <p className="font-semibold text-slate-800">✦ Preferences, not a test. They change over time, so ask me. ✦</p>
        <p>
          {ETHICS_NOTE} · {date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })} · Make your own:{' '}
          <a href={appUrl} className="text-brand-800 underline">
            {appUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
          </a>
        </p>
      </footer>
      </div>
    </article>
  )
})
