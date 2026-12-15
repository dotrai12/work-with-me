import { ArrowLeft, ArrowRight, Copy, Download, FileText, Image, Link2, MessageCircle, Palette, Pencil, Trophy } from 'lucide-react'
import { useMemo, useRef, useState, type RefObject } from 'react'
import { ETHICS_NOTE } from '../config/levels'
import type { AppState, CardId, ThemeId } from '../config/types'
import { ProfileDocument, type CardControls } from '../components/ProfileDocument'
import { Button, ScreenHeading, useToast } from '../components/ui'
import { copyText, downloadPng, printProfile, slug } from '../lib/exporting'
import { toMarkdown, toPlainText } from '../lib/exportText'
import { buildProfile } from '../lib/profile'
import { shareUrl } from '../lib/state'
import { computeXp } from '../lib/xp'

export const appUrl = () => `${window.location.origin}${window.location.pathname}`

const THEMES: { id: ThemeId; name: string; swatch: string }[] = [
  { id: 'lagoon', name: 'Aqua', swatch: '#1667e0' },
  { id: 'sunset', name: 'Bubblegum', swatch: '#c81f8f' },
  { id: 'grape', name: 'Cyber', swatch: '#7130ea' },
]

export function ThemePicker({ value, onChange }: { value: ThemeId; onChange: (t: ThemeId) => void }) {
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Colour theme</legend>
      <Palette size={16} className="text-slate-500" aria-hidden="true" />
      {THEMES.map((t) => (
        <label key={t.id} className="cursor-pointer">
          <input type="radio" name="theme" value={t.id} checked={value === t.id} onChange={() => onChange(t.id)} className="peer sr-only" />
          <span
            className="flex h-9 items-center gap-1.5 rounded-full border-2 border-slate-200 bg-white px-3 text-xs font-semibold peer-checked:border-slate-900 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-brand-500"
          >
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: t.swatch }} aria-hidden="true" />
            {t.name}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

export function ReviewScreen({
  state,
  onToggleHidden,
  onEdit,
  onRetake,
  onDone,
  onChat,
}: {
  state: AppState
  onToggleHidden: (id: CardId) => void
  onEdit: (id: CardId) => void
  onRetake: (id: CardId) => void
  onDone: () => void
  onChat: () => void
}) {
  const model = useMemo(() => buildProfile(state, { includeHidden: true }), [state])
  const controls: CardControls = { onToggleHidden, onEdit, onRetake }
  return (
    <div className="profile-shell mx-auto max-w-4xl px-3 py-6 sm:px-6">
      <div className="no-print mb-5 px-2">
        <Button variant="ghost" className="-ml-3 px-3" onClick={onChat}>
          <MessageCircle size={18} aria-hidden="true" /> Back to the chat
        </Button>
        <ScreenHeading className="mt-2 text-2xl font-extrabold">Review your profile</ScreenHeading>
        <p className="mt-1 max-w-2xl text-slate-600">
          Hide, edit or re-take any card. Hidden cards are left off your profile and out of share links. <strong>Stress and support</strong> stays hidden unless
          you switch it on.
        </p>
      </div>
      <ProfileDocument model={model} controls={controls} appUrl={appUrl()} />
      <div className="no-print sticky bottom-0 mt-5 flex justify-end bg-gradient-to-t from-slate-50 via-slate-50 to-transparent px-2 pb-4 pt-6">
        <Button onClick={onDone} className="px-7 text-base shadow-md">
          Looks good, finish <ArrowRight size={18} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

function ExportBar({ state, docRef, toast }: { state: AppState; docRef: RefObject<HTMLDivElement | null>; toast: (m: string) => void }) {
  const [busy, setBusy] = useState(false)
  const model = buildProfile(state)
  const name = state.about.name || 'me'
  const file = `work-with-${slug(name)}`
  const act = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-brand-50 hover:ring-brand-300'
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={act} onClick={() => docRef.current && printProfile(docRef.current, file)}>
        <Download size={16} aria-hidden="true" /> Download PDF
      </button>
      <button
        type="button"
        className={act}
        disabled={busy}
        onClick={async () => {
          if (!docRef.current) return
          setBusy(true)
          try {
            await downloadPng(docRef.current, `${file}.png`)
            toast('Image downloaded')
          } catch {
            toast("Couldn't make the image. Try the PDF instead.")
          } finally {
            setBusy(false)
          }
        }}
      >
        <Image size={16} aria-hidden="true" /> {busy ? 'Making image…' : 'Download image'}
      </button>
      <button
        type="button"
        className={act}
        onClick={async () => toast((await copyText(toMarkdown(model, shareUrl(state)))) ? 'Markdown copied' : "Couldn't copy")}
      >
        <FileText size={16} aria-hidden="true" /> Copy as Markdown
      </button>
      <button
        type="button"
        className={act}
        onClick={async () => toast((await copyText(toPlainText(model, shareUrl(state)))) ? 'Text copied' : "Couldn't copy")}
      >
        <Copy size={16} aria-hidden="true" /> Copy as text
      </button>
    </div>
  )
}

export function ProfileScreen({
  state,
  onTheme,
  onReview,
  onChat,
}: {
  state: AppState
  onTheme: (t: ThemeId) => void
  onReview: () => void
  onChat: () => void
}) {
  const docRef = useRef<HTMLDivElement>(null)
  const { show, node } = useToast()
  const model = useMemo(() => buildProfile(state), [state])
  const { badges } = computeXp(state.answers, state.completedLevels)

  const share = async () => {
    const url = shareUrl(state)
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> }
    if (nav.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await nav.share({ title: `How to work with ${state.about.name || 'me'}`, url })
        return
      } catch {
        // fall back to copying
      }
    }
    show((await copyText(url)) ? 'Share link copied' : "Couldn't copy the link")
  }

  return (
    <div className="profile-shell mx-auto max-w-4xl px-3 py-6 sm:px-6">
      <div className="no-print mb-5 space-y-4 px-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" className="-ml-3 px-3" onClick={onReview}>
            <ArrowLeft size={18} aria-hidden="true" /> Review
          </Button>
          <Button variant="ghost" onClick={onChat}>
            <MessageCircle size={18} aria-hidden="true" /> Chat with Pip
          </Button>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-accent-100 p-4">
          <Trophy className="shrink-0 text-accent-700" size={28} aria-hidden="true" />
          <ScreenHeading className="text-lg font-bold text-slate-900">
            You earned {badges} badge{badges === 1 ? '' : 's'}. Your guide is ready!
          </ScreenHeading>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={share}>
            <Link2 size={18} aria-hidden="true" /> Share link
          </Button>
          <ExportBar state={state} docRef={docRef} toast={show} />
        </div>
        <p className="text-xs text-slate-600">
          A share link holds your visible answers inside the link itself, so nothing is stored on a server. Anyone with the link can see those cards.
        </p>
        <ThemePicker value={state.theme} onChange={onTheme} />
      </div>
      <ProfileDocument ref={docRef} model={model} appUrl={appUrl()} />
      {node}
    </div>
  )
}

export function SharedScreen({ state, onEditCopy, onMakeOwn }: { state: AppState; onEditCopy: () => void; onMakeOwn: () => void }) {
  const docRef = useRef<HTMLDivElement>(null)
  const { show, node } = useToast()
  const model = useMemo(() => buildProfile(state), [state])
  return (
    <div className="profile-shell mx-auto max-w-4xl px-3 py-6 sm:px-6">
      <div className="no-print mb-5 space-y-3 px-2">
        <ScreenHeading className="text-2xl font-extrabold">How to work with {state.about.name || 'this person'}</ScreenHeading>
        <p className="text-sm text-slate-600">{ETHICS_NOTE}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onMakeOwn}>
            Make your own <ArrowRight size={18} aria-hidden="true" />
          </Button>
          <Button variant="secondary" onClick={onEditCopy}>
            <Pencil size={16} aria-hidden="true" /> Edit a copy
          </Button>
        </div>
        <ExportBar state={state} docRef={docRef} toast={show} />
      </div>
      <ProfileDocument ref={docRef} model={model} appUrl={appUrl()} />
      {node}
    </div>
  )
}
