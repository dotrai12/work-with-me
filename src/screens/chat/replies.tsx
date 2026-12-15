import type { ReactNode } from 'react'
import type { Level } from '../../config/levels'
import type { Answer, Answers, Question, SingleQuestion, SliderQuestion, ThisOrThatQuestion } from '../../config/types'
import { ReplyButton } from '../../components/chat'
import { LevelIcon } from '../../components/ui'
import { MultiInput, QuickfireInput, RankInput } from '../../components/inputs'
import { SLIDER_CHIPS } from '../../lib/answers'
import { scoreDimensions } from '../../lib/scoring'

// Pieces of a level's chat: the reply options for each kind of question, and the badge a level earns.

/** The one-line "what this says about you" shown when a level is cleared. */
export function levelReveal(level: Level, answers: Answers): string {
  if (level.id === 'fun') return 'Your Fun corner is ready. People love this bit.'
  const results = scoreDimensions(answers)
  const scored = level.dimensions.map((c) => results[c]).filter((r) => r.raw !== null)
  if (!scored.length) return 'Anything you wrote in your own words will show on your profile.'
  scored.sort((a, b) => Math.abs(b.raw! - 50) - Math.abs(a.raw! - 50))
  return scored[0].pole!.reveal
}

export function BadgeCard({ level, answers }: { level: Level; answers: Answers }) {
  return (
    <div className="chat-badge">
      <span className="y2k-orb chat-badge-orb">
        <LevelIcon name={level.icon} size={26} />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-widest text-accent-700">Badge unlocked</span>
        <span className="block font-bold text-slate-900">
          Level {level.number} cleared: {level.funName}!
        </span>
        <span className="mt-0.5 block text-sm text-slate-700">{levelReveal(level, answers)}</span>
      </span>
    </div>
  )
}

// ---------- Reply options for a level question ----------

export type Change = (patch: Partial<Answer>, opts?: { advance?: boolean; openText?: boolean }) => void

export function QuestionReplies({ q, answer, onChange }: { q: Question; answer: Answer; onChange: Change }) {
  const wrap = (node: ReactNode, hint?: string) => (
    <>
      {hint && <p className="chat-hint">{hint}</p>}
      {node}
    </>
  )
  switch (q.type) {
    case 'single':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} />, 'Tap a reply')
    case 'thisorthat':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} pair />, 'This or that?')
    case 'slider':
      return wrap(<SliderReplies q={q} answer={answer} onChange={onChange} />, 'A or B? Tap a reply')
    case 'multi':
      return wrap(<div className="chat-card"><MultiInput q={q} answer={answer} onChange={onChange} /></div>, 'Pick, then press Send')
    case 'rank':
      return wrap(<div className="chat-card"><RankInput q={q} answer={answer} onChange={onChange} /></div>, 'Put them in order, then press Send')
    case 'timerange':
      return wrap(null, 'Type the time in the box below, with AM or PM')
    case 'quickfire':
      return wrap(<div className="chat-card"><QuickfireInput q={q} answer={answer} onChange={onChange} /></div>)
    case 'text':
      return wrap(null, 'Type your answer in the box below')
  }
}

function ReplyList({ q, answer, onChange, pair }: { q: SingleQuestion | ThisOrThatQuestion; answer: Answer; onChange: Change; pair?: boolean }) {
  return (
    <div role="radiogroup" aria-label={q.prompt} className={pair ? 'mx-auto grid max-w-md grid-cols-2 gap-2' : 'flex flex-col items-center gap-2'}>
      {q.options.map((opt, i) => (
        <ReplyButton
          key={opt.label}
          icon={opt.icon}
          selected={answer.choice === i}
          onSelect={() => onChange({ choice: i }, opt.opensText ? { openText: true } : { advance: true })}
        >
          {opt.label}
          {opt.hint && <span className="chat-reply-hint">{opt.hint}</span>}
        </ReplyButton>
      ))}
    </div>
  )
}

/** A or B on a five-point scale, as a row of short quick-reply chips. */
function SliderReplies({ q, answer, onChange }: { q: SliderQuestion; answer: Answer; onChange: Change }) {
  return (
    <div role="radiogroup" aria-label={`A: ${q.left}. B: ${q.right}`} className="flex flex-wrap justify-center gap-2">
      {SLIDER_CHIPS.map((label, stop) => (
        <ReplyButton key={stop} chip selected={answer.choice === stop} onSelect={() => onChange({ choice: stop }, { advance: true })}>
          {label}
        </ReplyButton>
      ))}
    </div>
  )
}

/** The question; an A-or-B question lays out both options in the same message. */
export function QuestionText({ q, text }: { q?: Question; text: ReactNode }) {
  if (q?.type !== 'slider') return <>{text}</>
  return (
    <>
      {text}
      <span className="chat-pole">
        <b aria-hidden="true">A</b>
        <span>
          <span className="sr-only">A: </span>
          {q.left}
        </span>
      </span>
      <span className="chat-pole">
        <b aria-hidden="true">B</b>
        <span>
          <span className="sr-only">B: </span>
          {q.right}
        </span>
      </span>
    </>
  )
}
