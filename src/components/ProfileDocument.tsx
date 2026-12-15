import { Clock, Eye, EyeOff, Pencil, RotateCcw } from 'lucide-react'
import { forwardRef, type ReactNode } from 'react'
import { ETHICS_NOTE } from '../config/levels'
import type { CardId } from '../config/types'
import type { CardModel, DimensionRow, ProfileModel } from '../lib/profile'
import { Avatar, LevelIcon } from './ui'

export interface CardControls {
  onToggleHidden: (id: CardId) => void
  onEdit: (id: CardId) => void
  onRetake: (id: CardId) => void
}

function Spectrum({ d }: { d: DimensionRow }) {
  if (d.ownWords) {
    return (
      <div className="mb-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{d.name}</div>
        {d.ownWords.map((w, i) => (
          <p key={i} className="mt-0.5 whitespace-pre-wrap border-l-2 border-brand-300 pl-2 italic text-slate-800">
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
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{d.name}</span>
        <span className="font-bold text-brand-800">{d.label}</span>
      </div>
      <div className="relative my-1 h-2.5 rounded-full border border-slate-300 bg-gradient-to-r from-brand-100 via-white to-brand-100">
        <div className="absolute inset-y-0 left-1/3 w-px bg-slate-300" />
        <div className="absolute inset-y-0 left-2/3 w-px bg-slate-300" />
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-700 shadow ring-1 ring-brand-900"
          style={{ left: `${Math.min(97, Math.max(3, pos))}%` }}
        />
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
        <span key={i} className="chip inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-800">
          {it.icon && (
            <span className="chip-icon" aria-hidden="true">
              {it.icon}
            </span>
          )}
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
        <p key={i} className="whitespace-pre-wrap rounded-lg bg-brand-50 px-2 py-1 text-slate-800">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-800">In my words: </span>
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
    <section
      aria-label={title}
      className={`card rounded-xl border bg-white p-3 ${hidden ? 'border-dashed border-slate-300 opacity-60' : 'border-slate-200'}`}
    >
      <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-slate-900">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-100 text-brand-800">
          <LevelIcon name={icon} size={14} />
        </span>
        {title}
        {hidden && <span className="ml-auto rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">Hidden</span>}
      </h3>
      {children}
      {controls && (
        <div className="no-print mt-3 flex flex-wrap gap-1 border-t border-slate-100 pt-2">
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
              <dt className="inline text-[11px] font-semibold text-slate-700">{t.label}: </dt>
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
    <article ref={ref} className="profile-doc mx-auto w-full max-w-[820px] rounded-2xl bg-white p-5 text-slate-900 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <header className="flex flex-col gap-4 border-b-2 border-brand-600 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Avatar kind={a.avatar.kind} value={a.avatar.value} name={a.name} size={60} />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-700">How to work with me</p>
            <h2 className="text-2xl font-extrabold leading-tight">{a.name || 'Me'}</h2>
            {sub && <p className="text-[13px] text-slate-700">{sub}</p>}
            {a.pronouns && <p className="text-[12px] text-slate-600">Pronouns: {a.pronouns}</p>}
          </div>
        </div>
        <dl className="grid flex-1 gap-x-4 gap-y-0.5 text-[12px] sm:ml-auto sm:max-w-[300px]">
          <div className="flex gap-1">
            <dt className="font-semibold text-slate-700">Time zone:</dt>
            <dd>{a.timezone.replace(/_/g, ' ')}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="font-semibold text-slate-700">Working hours:</dt>
            <dd>{model.workHours}</dd>
          </div>
          {model.focusHours && (
            <div className="flex gap-1">
              <dt className="font-semibold text-slate-700">Focus hours:</dt>
              <dd>{model.focusHours}</dd>
            </div>
          )}
          {model.reachHours && (
            <div className="mt-1 flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1">
              <Clock size={13} className="text-brand-700" aria-hidden="true" />
              <dt className="font-semibold text-brand-900">Best hours to reach me:</dt>
              <dd className="font-semibold">{model.reachHours}</dd>
            </div>
          )}
        </dl>
      </header>

      {model.workStyle && (
        <p className="mt-4 text-[15px]">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-widest text-brand-700">My work style in one line:</span>
          <strong className="text-brand-900">{model.workStyle}.</strong>
        </p>
      )}

      {model.tips.length > 0 && (
        <section className="tips mt-3 rounded-xl border-2 border-brand-200 bg-brand-50 p-3" aria-label="Top tips for working with me">
          <h3 className="mb-1.5 text-[13px] font-bold text-brand-900">
            My top {model.tips.length} tip{model.tips.length > 1 ? 's' : ''} for working with me
          </h3>
          <ol className="grid gap-1 sm:grid-cols-1">
            {model.tips.map((t, i) => (
              <li key={t.key} className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">{i + 1}</span>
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
                    <span className="text-xl" aria-hidden="true">
                      {h.icon}
                    </span>
                    {h.label}
                  </span>
                ))}
              </div>
            )}
            <dl className="space-y-1">
              {f.thisOrThat.length > 0 && (
                <div>
                  <dt className="inline text-[11px] font-semibold text-slate-700">This or that: </dt>
                  <dd className="inline">
                    <Chips items={f.thisOrThat} />
                  </dd>
                </div>
              )}
              {f.snack && (
                <div>
                  <dt className="inline text-[11px] font-semibold text-slate-700">Go-to snack: </dt>
                  <dd className="inline">
                    <Chips items={[f.snack]} />
                  </dd>
                </div>
              )}
              {f.talent && (
                <div>
                  <dt className="inline text-[11px] font-semibold text-slate-700">Hidden talent: </dt>
                  <dd className="inline">
                    <Chips items={[f.talent]} />
                  </dd>
                </div>
              )}
              {f.funFact && (
                <div>
                  <dt className="inline text-[11px] font-semibold text-slate-700">Fun fact: </dt>
                  <dd className="inline whitespace-pre-wrap">{f.funFact}</dd>
                </div>
              )}
              {f.askMe && (
                <div>
                  <dt className="inline text-[11px] font-semibold text-slate-700">Ask me about: </dt>
                  <dd className="inline whitespace-pre-wrap">{f.askMe}</dd>
                </div>
              )}
            </dl>
            <Notes notes={f.notes} />
          </CardShell>
        )}
      </div>

      <footer className="mt-2 border-t border-slate-200 pt-2 text-[10px] text-slate-600">
        <p className="font-semibold text-slate-800">Preferences, not a test. They change over time, so ask me.</p>
        <p>
          {ETHICS_NOTE} · {date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })} · Make your own:{' '}
          <a href={appUrl} className="text-brand-800 underline">
            {appUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
          </a>
        </p>
      </footer>
    </article>
  )
})
