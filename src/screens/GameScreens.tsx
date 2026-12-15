import confetti from 'canvas-confetti'
import { ArrowLeft, ArrowRight, BookOpen, Check, Lock, Map as MapIcon, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ETHICS_NOTE, LEVELS, STRESS_NOTE, type Level } from '../config/levels'
import { questionsForLevel } from '../config/questions'
import type { About, Answers, LevelId } from '../config/types'
import { TimeRangeInput } from '../components/inputs'
import { Avatar, Button, LevelIcon, ScreenHeading, XpCounter } from '../components/ui'
import { scoreDimensions } from '../lib/scoring'
import { XP_PER_LEVEL } from '../lib/xp'

export function StartScreen({
  hasProgress,
  onStart,
  onContinue,
  onResearch,
}: {
  hasProgress: boolean
  onStart: () => void
  onContinue: () => void
  onResearch: () => void
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-10">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-3xl text-white shadow-md" aria-hidden="true">
        🧭
      </div>
      <p className="text-sm font-bold uppercase tracking-widest text-brand-700">Work With Me</p>
      <ScreenHeading className="mt-2 text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
        Make a one-page guide so your team knows how you work best.
      </ScreenHeading>
      <p className="mt-4 text-lg text-slate-700">
        About 60 quick questions across 11 levels. Takes <strong>8 to 12 minutes</strong>. Tap, slide and pick; skip anything you like.
      </p>
      <ul className="mt-5 space-y-2 text-[15px] text-slate-700">
        <li className="flex gap-2">
          <span aria-hidden="true">🙌</span> No right answers. Both ends of every spectrum are strengths.
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true">🔒</span> Private by default. No account, and nothing leaves your device unless you make a share link.
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true">📄</span> Download a PDF or image, copy it as text, or share a link.
        </li>
      </ul>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {hasProgress && (
          <Button onClick={onContinue} className="px-7 text-base">
            Continue where I left off <ArrowRight size={18} aria-hidden="true" />
          </Button>
        )}
        <Button onClick={onStart} variant={hasProgress ? 'secondary' : 'primary'} className="px-7 text-base">
          {hasProgress ? 'Start over' : 'Start'} {!hasProgress && <ArrowRight size={18} aria-hidden="true" />}
        </Button>
      </div>
      <p className="mt-8 rounded-xl bg-white p-4 text-sm text-slate-600 ring-1 ring-slate-200">{ETHICS_NOTE}</p>
      <button type="button" onClick={onResearch} className="mt-4 inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-brand-800 underline underline-offset-4">
        <BookOpen size={16} aria-hidden="true" /> About the research
      </button>
    </main>
  )
}

const AVATAR_EMOJI = ['🦊', '🐼', '🦉', '🐢', '🐙', '🦄', '🌻', '🌵', '🚀', '🎧', '☕', '🧩']

function timezones(current: string): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []
    return list.includes(current) ? list : [current, ...list]
  } catch {
    return [current]
  }
}

export function AboutScreen({ about, onChange, onDone, onBack }: { about: About; onChange: (a: About) => void; onDone: () => void; onBack: () => void }) {
  const zones = useMemo(() => timezones(about.timezone), [about.timezone])
  const set = <K extends keyof About>(k: K, v: About[K]) => onChange({ ...about, [k]: v })
  const field = 'w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-base focus:border-brand-500 focus:outline-none'
  const text = (k: 'name' | 'role' | 'team' | 'pronouns', label: string, placeholder: string, optional = false) => (
    <div>
      <label htmlFor={`about-${k}`} className="mb-1 block text-sm font-semibold text-slate-800">
        {label} {optional && <span className="font-normal text-slate-500">(optional)</span>}
      </label>
      <input id={`about-${k}`} className={field} value={about[k]} maxLength={60} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} autoComplete={k === 'name' ? 'name' : 'off'} />
    </div>
  )
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <Button variant="ghost" className="-ml-3 px-3" onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" /> Back
      </Button>
      <ScreenHeading className="mt-2 text-2xl font-extrabold">About you</ScreenHeading>
      <p className="mt-1 text-slate-600">This goes in your profile header. None of it is scored.</p>
      <form
        className="mt-6 space-y-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault()
          onDone()
        }}
      >
        <div className="flex items-center gap-4">
          <Avatar kind={about.avatar.kind} value={about.avatar.value} name={about.name} size={64} />
          <fieldset className="flex-1">
            <legend className="mb-1 text-sm font-semibold text-slate-800">Avatar</legend>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={about.avatar.kind === 'initials'}
                onClick={() => set('avatar', { kind: 'initials', value: '' })}
                className={`h-11 rounded-full border-2 px-3 text-sm font-bold ${about.avatar.kind === 'initials' ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200'}`}
              >
                Initials
              </button>
              {AVATAR_EMOJI.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`Use ${e} as avatar`}
                  aria-pressed={about.avatar.kind === 'emoji' && about.avatar.value === e}
                  onClick={() => set('avatar', { kind: 'emoji', value: e })}
                  className={`h-11 w-11 rounded-full border-2 text-xl ${about.avatar.kind === 'emoji' && about.avatar.value === e ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        {text('name', 'Name', 'e.g. Sam Rivera')}
        <div className="grid gap-5 sm:grid-cols-2">
          {text('role', 'Role', 'e.g. Product designer')}
          {text('team', 'Team', 'e.g. Growth')}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {text('pronouns', 'Pronouns', 'e.g. they/them', true)}
          <div>
            <label htmlFor="about-tz" className="mb-1 block text-sm font-semibold text-slate-800">
              Time zone
            </label>
            <select id="about-tz" className={field} value={about.timezone} onChange={(e) => set('timezone', e.target.value)}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">Usual working hours</legend>
          <TimeRangeInput label="Usual working hours" value={about.workHours} onChange={(v) => set('workHours', v)} />
        </fieldset>
        <Button type="submit" className="w-full text-base">
          To the level map <MapIcon size={18} aria-hidden="true" />
        </Button>
      </form>
    </main>
  )
}

export function LevelMap({
  completed,
  xp,
  badges,
  onPlay,
  onAbout,
  onReview,
  onResearch,
}: {
  completed: LevelId[]
  xp: number
  badges: number
  onPlay: (id: LevelId) => void
  onAbout: () => void
  onReview: () => void
  onResearch: () => void
}) {
  const nextIndex = LEVELS.findIndex((l) => !completed.includes(l.id))
  const allDone = nextIndex === -1
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" className="-ml-3 px-3" onClick={onAbout}>
          <ArrowLeft size={18} aria-hidden="true" /> About you
        </Button>
        <XpCounter xp={xp} />
      </div>
      <ScreenHeading className="mt-2 text-2xl font-extrabold">Level map</ScreenHeading>
      <p className="mt-1 text-slate-600">
        {allDone ? 'All levels cleared!' : `${completed.length} of ${LEVELS.length} levels cleared · ${badges} badge${badges === 1 ? '' : 's'}`}
      </p>

      {(completed.length > 0 || allDone) && (
        <div className={`mt-4 rounded-2xl p-4 ${allDone ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-200'}`}>
          <p className={`text-sm ${allDone ? 'text-brand-50' : 'text-slate-600'}`}>
            {allDone ? 'Your guide is ready to review.' : 'You can preview your guide any time; unanswered levels are left out.'}
          </p>
          <Button onClick={onReview} variant={allDone ? 'secondary' : 'subtle'} className="mt-2">
            <Sparkles size={18} aria-hidden="true" /> {allDone ? 'Review my profile' : 'Preview my profile'}
          </Button>
        </div>
      )}

      <ol className="relative mt-6 space-y-3">
        <div className="absolute bottom-6 left-[27px] top-6 w-1 rounded-full bg-slate-200" aria-hidden="true" />
        {LEVELS.map((l, i) => {
          const done = completed.includes(l.id)
          const current = i === nextIndex
          const locked = !done && !current
          return (
            <li key={l.id} className="relative">
              <button
                type="button"
                disabled={locked}
                onClick={() => onPlay(l.id)}
                aria-label={`Level ${l.number}: ${l.funName}, ${l.title}. ${done ? 'Cleared. Play again.' : current ? 'Next up.' : 'Locked.'}`}
                className={`flex w-full items-center gap-4 rounded-2xl p-2 pr-4 text-left transition ${
                  locked ? 'cursor-not-allowed' : 'hover:bg-white hover:shadow-sm'
                } ${current ? 'bg-white shadow-sm ring-2 ring-brand-500' : ''}`}
              >
                <span
                  className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 ${
                    done
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : current
                        ? 'anim-pulse border-brand-500 bg-white text-brand-700'
                        : 'border-slate-200 bg-slate-100 text-slate-400'
                  }`}
                >
                  {locked ? <Lock size={20} aria-hidden="true" /> : <LevelIcon name={l.icon} size={24} />}
                  {done && (
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-white ring-2 ring-white">
                      <Check size={14} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="flex-1">
                  <span className={`block text-xs font-bold uppercase tracking-wide ${locked ? 'text-slate-400' : 'text-brand-700'}`}>Level {l.number}</span>
                  <span className={`block text-lg font-bold ${locked ? 'text-slate-500' : 'text-slate-900'}`}>{l.funName}</span>
                  <span className={`block text-sm ${locked ? 'text-slate-400' : 'text-slate-600'}`}>{l.title}</span>
                </span>
                {current && <ArrowRight className="text-brand-700" aria-hidden="true" />}
              </button>
            </li>
          )
        })}
      </ol>
      <button type="button" onClick={onResearch} className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-800 underline underline-offset-4">
        <BookOpen size={16} aria-hidden="true" /> About the research
      </button>
    </main>
  )
}

export function LevelIntro({ level, onStart, onMap }: { level: Level; onStart: () => void; onMap: () => void }) {
  const count = questionsForLevel(level.id).length
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-6">
      <Button variant="ghost" className="-ml-3 self-start px-3" onClick={onMap}>
        <ArrowLeft size={18} aria-hidden="true" /> Level map
      </Button>
      <div className="anim-pop my-auto rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <LevelIcon name={level.icon} size={38} />
        </div>
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-brand-700">
          Level {level.number} · {level.title}
        </p>
        <ScreenHeading className="mt-1 text-3xl font-extrabold">{level.funName}</ScreenHeading>
        <p className="mt-3 text-lg text-slate-700">{level.blurb}</p>
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          <strong className="text-slate-800">Why we ask: </strong>
          {level.why}
        </p>
        {level.id === 'stress' && <p className="mt-3 rounded-xl bg-accent-100 p-3 text-sm text-slate-800">{STRESS_NOTE}</p>}
        <p className="mt-4 text-sm text-slate-500">
          {count} questions · +{XP_PER_LEVEL} XP and a badge for finishing
        </p>
        <Button onClick={onStart} className="mt-5 w-full text-base">
          Let's go <ArrowRight size={18} aria-hidden="true" />
        </Button>
      </div>
    </main>
  )
}

function levelReveal(level: Level, answers: Answers): string {
  if (level.id === 'fun') return 'Your Fun corner is ready. People love this bit.'
  const results = scoreDimensions(answers)
  const scored = level.dimensions.map((c) => results[c]).filter((r) => r.raw !== null)
  if (!scored.length) return "Nothing scored in this level, and that's fine. Anything you wrote in your own words will show on your profile."
  scored.sort((a, b) => Math.abs(b.raw! - 50) - Math.abs(a.raw! - 50))
  return scored[0].pole!.reveal
}

export function LevelComplete({
  level,
  nextLevel,
  answers,
  xp,
  onNext,
  onMap,
}: {
  level: Level
  /** The next level still to play, or undefined when everything is cleared. */
  nextLevel?: Level
  answers: Answers
  xp: number
  onNext: () => void
  onMap: () => void
}) {
  const [reveal] = useState(() => levelReveal(level, answers))
  useEffect(() => {
    const fire = confetti({ particleCount: 110, spread: 75, origin: { y: 0.35 }, disableForReducedMotion: true })
    return () => {
      void fire
      confetti.reset()
    }
  }, [])
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-6">
      <div className="anim-pop rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-accent-500 bg-brand-600 text-white shadow-md">
          <LevelIcon name={level.icon} size={42} />
        </div>
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-accent-700">Badge unlocked · +{XP_PER_LEVEL} XP</p>
        <ScreenHeading className="mt-1 text-3xl font-extrabold">{level.funName} cleared!</ScreenHeading>
        <p className="mt-4 rounded-2xl bg-brand-50 p-4 text-lg font-medium text-brand-900">{reveal}</p>
        <div className="mt-4 flex justify-center">
          <XpCounter xp={xp} />
        </div>
        <div className="mt-6 flex flex-col gap-3">
          <Button onClick={onNext} className="w-full text-base">
            {nextLevel ? (
              <>
                Next level: {nextLevel.funName} <ArrowRight size={18} aria-hidden="true" />
              </>
            ) : (
              <>
                <Sparkles size={18} aria-hidden="true" /> See my profile
              </>
            )}
          </Button>
          <Button variant="secondary" onClick={onMap} className="w-full">
            <MapIcon size={18} aria-hidden="true" /> Level map
          </Button>
        </div>
      </div>
    </main>
  )
}
