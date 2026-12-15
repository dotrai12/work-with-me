import confetti from 'canvas-confetti'
import { playSound } from '../lib/sounds'
import { ArrowLeft, ArrowRight, BookOpen, Check, Map as MapIcon, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LEVELS, STRESS_NOTE, type Level } from '../config/levels'
import { questionsForLevel } from '../config/questions'
import type { Answers, LevelId } from '../config/types'
import { Button, LevelIcon, ScreenHeading, XpCounter } from '../components/ui'
import { scoreDimensions } from '../lib/scoring'
import { XP_PER_LEVEL } from '../lib/xp'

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
    <main className="mx-auto max-w-xl px-5 py-6 md:max-w-4xl md:px-8 md:py-10">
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
      {!allDone && <p className="mt-1 text-sm text-slate-500">Play in any order. We suggest starting with the highlighted level.</p>}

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

      <ol className="relative mt-6 space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
        <div className="absolute bottom-6 left-[27px] top-6 w-1 rounded-full bg-slate-200 md:hidden" aria-hidden="true" />
        {LEVELS.map((l, i) => {
          const done = completed.includes(l.id)
          const current = i === nextIndex
          const count = questionsForLevel(l.id).length
          return (
            <li key={l.id} className="relative">
              <button
                type="button"
                onClick={() => onPlay(l.id)}
                aria-label={`Level ${l.number}: ${l.funName}, ${l.title}. ${count} questions. ${done ? 'Cleared. Play again.' : current ? 'Suggested next.' : 'Not played yet.'}`}
                className={`flex w-full items-center gap-4 rounded-2xl p-2 pr-4 text-left transition hover:bg-white hover:shadow-sm md:h-full md:p-3 ${
                  current ? 'bg-white shadow-sm ring-2 ring-brand-500' : 'md:bg-white/60 md:ring-1 md:ring-white'
                }`}
              >
                <span
                  className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 ${
                    done
                      ? 'y2k-orb border-brand-600 bg-brand-600 text-white'
                      : current
                        ? 'anim-pulse border-brand-500 bg-white text-brand-700'
                        : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <LevelIcon name={l.icon} size={24} />
                  {done && (
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-white ring-2 ring-white">
                      <Check size={14} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="flex-1">
                  <span className="block text-xs font-bold uppercase tracking-wide text-brand-700">Level {l.number}</span>
                  <span className="block text-lg font-bold text-slate-900">{l.funName}</span>
                  <span className="block text-sm text-slate-600">
                    {l.title} · {count} questions
                  </span>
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
      <div className="y2k-window anim-pop my-auto p-6 pt-14 text-center sm:p-8 sm:pt-16" data-title={`level_${level.number}.exe`}>
        <div className="y2k-orb mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-700">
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
    playSound('levelUp')
    const fire = confetti({ particleCount: 110, spread: 75, origin: { y: 0.35 }, disableForReducedMotion: true })
    return () => {
      void fire
      confetti.reset()
    }
  }, [])
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-6">
      <div className="y2k-window anim-pop p-6 pt-14 text-center sm:p-8 sm:pt-16" data-title="badge_unlocked.exe">
        <div className="y2k-orb mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-accent-500 bg-brand-600 text-white shadow-md">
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
