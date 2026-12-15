import { ArrowLeft, ArrowRight, Map as MapIcon, PencilLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Level } from '../config/levels'
import { WRITE_OWN_MAX } from '../config/questions'
import type { Answer, Question } from '../config/types'
import {
  MultiInput,
  QuickfireInput,
  RankInput,
  ShortTextInput,
  SingleInput,
  SliderInput,
  ThisOrThatInput,
  TimeRangeInput,
} from '../components/inputs'
import { Button, LevelIcon, ProgressBar, ScreenHeading, XpCounter, prefersReducedMotion } from '../components/ui'
import { hasChoice } from '../lib/answers'

interface Props {
  level: Level
  question: Question
  index: number
  total: number
  answer?: Answer
  xp: number
  onAnswer: (a: Answer) => void
  onNext: () => void
  onSkip: () => void
  onBack: () => void
  onMap: () => void
}

export function QuestionScreen({ level, question: q, index, total, answer, xp, onAnswer, onNext, onSkip, onBack, onMap }: Props) {
  const [textOpen, setTextOpen] = useState(!!answer?.text)
  const advanceTimer = useRef<number | undefined>(undefined)
  const textRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => () => window.clearTimeout(advanceTimer.current), [])

  const current: Answer = answer && !answer.skipped ? answer : {}
  const canNext = hasChoice(q, current) || !!current.text?.trim() || q.type === 'rank' || q.type === 'timerange'

  const change = (patch: Partial<Answer>, opts: { advance?: boolean; openText?: boolean } = {}) => {
    const next: Answer = { ...current, ...patch }
    delete next.skipped
    onAnswer(next)
    if (opts.openText) {
      setTextOpen(true)
      window.setTimeout(() => textRef.current?.focus(), 50)
      return
    }
    if (opts.advance && !textOpen) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = window.setTimeout(onNext, prefersReducedMotion() ? 150 : 420)
    }
  }

  const next = () => {
    window.clearTimeout(advanceTimer.current)
    // Rank and time range start with a sensible default; pressing Next accepts it.
    if (!hasChoice(q, current) && !current.text?.trim()) {
      if (q.type === 'rank') onAnswer({ ...current, choice: q.options.map((_, i) => i) })
      if (q.type === 'timerange') onAnswer({ ...current, choice: q.defaultRange })
    }
    onNext()
  }

  const timeValue: [number, number] =
    Array.isArray(current.choice) && current.choice.length === 2 ? (current.choice as [number, number]) : q.type === 'timerange' ? q.defaultRange : [9, 12]

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-6 pt-3 sm:px-6">
      <header className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" className="-ml-3 px-3" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" /> Back
          </Button>
          <button
            type="button"
            onClick={onMap}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
          >
            <LevelIcon name={level.icon} size={18} />
            <span className="whitespace-nowrap">
              <span className="hidden sm:inline">Level {level.number}: </span>
              {level.funName}
            </span>
            <MapIcon size={16} className="text-slate-500" aria-label="Open level map" />
          </button>
          <XpCounter xp={xp} />
        </div>
        <div className="mt-2 flex items-center gap-3">
          <ProgressBar value={index + 1} max={total} label={`Question ${index + 1} of ${total} in this level`} />
          <span className="shrink-0 text-xs font-medium text-slate-600">
            {index + 1}/{total}
          </span>
        </div>
      </header>

      <main key={q.id} className="anim-pop flex flex-1 flex-col">
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
          <ScreenHeading className="mb-1 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">{q.prompt}</ScreenHeading>
          {q.source && <p className="mb-4 text-xs text-slate-500">{q.source}</p>}
          <div className={q.source ? '' : 'mt-4'}>
            {q.type === 'single' && <SingleInput q={q} answer={current} onChange={change} />}
            {q.type === 'thisorthat' && <ThisOrThatInput q={q} answer={current} onChange={change} />}
            {q.type === 'slider' && <SliderInput q={q} answer={current} onChange={change} />}
            {q.type === 'multi' && <MultiInput q={q} answer={current} onChange={change} />}
            {q.type === 'rank' && <RankInput q={q} answer={current} onChange={change} />}
            {q.type === 'timerange' && <TimeRangeInput label={q.prompt} value={timeValue} onChange={(v) => change({ choice: v })} />}
            {q.type === 'text' && <ShortTextInput q={q} answer={current} onChange={change} />}
            {q.type === 'quickfire' && <QuickfireInput q={q} answer={current} onChange={change} />}
          </div>

          {q.allowFreeText && q.type !== 'text' && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              {!textOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setTextOpen(true)
                    window.clearTimeout(advanceTimer.current)
                    window.setTimeout(() => textRef.current?.focus(), 50)
                  }}
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-900"
                >
                  <PencilLine size={16} aria-hidden="true" />
                  Rather say it in your own words?
                </button>
              ) : (
                <div>
                  <label htmlFor={`own-${q.id}`} className="mb-1 block text-sm font-semibold text-slate-700">
                    In my own words <span className="font-normal text-slate-500">(optional, shown exactly as you write it)</span>
                  </label>
                  <textarea
                    ref={textRef}
                    id={`own-${q.id}`}
                    rows={3}
                    maxLength={WRITE_OWN_MAX}
                    value={current.text ?? ''}
                    onChange={(e) => change({ text: e.target.value })}
                    className="w-full resize-none rounded-2xl border-2 border-slate-200 px-4 py-3 text-base focus:border-brand-500 focus:outline-none"
                  />
                  <p className="text-right text-xs text-slate-500">
                    {(current.text ?? '').length}/{WRITE_OWN_MAX} · +5 XP for using your own words
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <Button variant="ghost" onClick={onSkip}>
            Skip
          </Button>
          <Button onClick={next} disabled={!canNext}>
            {index + 1 === total ? 'Finish level' : 'Next'} <ArrowRight size={18} aria-hidden="true" />
          </Button>
        </div>
      </main>
    </div>
  )
}
