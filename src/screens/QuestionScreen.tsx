import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { BOT, BotLine, ChatShell, MeLine, ReplyButton, ToolButton, TypingLine, useReveal } from '../components/chat'
import type { Level } from '../config/levels'
import { WRITE_OWN_MAX } from '../config/questions'
import type { About, Answer, Answers, Question, SingleQuestion, SliderQuestion, ThisOrThatQuestion } from '../config/types'
import { MultiInput, QuickfireInput, RankInput, TimeRangeInput } from '../components/inputs'
import { LevelIcon, ProgressBar, ScreenHeading, XpCounter, prefersReducedMotion } from '../components/ui'
import { describeAnswer, hasChoice, sliderReply } from '../lib/answers'
import { playSound } from '../lib/sounds'

interface Props {
  level: Level
  question: Question
  index: number
  total: number
  /** Every question in this level, for the conversation so far. */
  levelQuestions: Question[]
  answers: Answers
  about: About
  /** Questions answered across every level, so people can see how far they are overall. */
  answeredOverall: number
  totalOverall: number
  answer?: Answer
  xp: number
  onAnswer: (a: Answer) => void
  onNext: () => void
  onSkip: () => void
  onBack: () => void
  onMap: () => void
}

type Change = (patch: Partial<Answer>, opts?: { advance?: boolean; openText?: boolean }) => void

export function QuestionScreen({
  level,
  question: q,
  index,
  total,
  levelQuestions,
  answers,
  about,
  answeredOverall,
  totalOverall,
  answer,
  xp,
  onAnswer,
  onNext,
  onSkip,
  onBack,
  onMap,
}: Props) {
  const reduced = prefersReducedMotion()
  // The first question of a level comes after the level's hello, one message at a time.
  const messages = index === 0 ? 2 : 1
  const { shown, typing } = useReveal(q.id, messages)
  const [showWhy, setShowWhy] = useState(false)
  const advanceTimer = useRef<number | undefined>(undefined)
  const composeRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => window.clearTimeout(advanceTimer.current), [])

  // Keep the current question at the top of the chat, with its replies below it.
  useLayoutEffect(() => {
    const log = logRef.current
    if (!log) return
    if (typing) log.scrollTop = log.scrollHeight
    else if (currentRef.current) log.scrollTop = Math.max(0, currentRef.current.offsetTop - 12)
  }, [typing, shown, showWhy])

  const current: Answer = answer && !answer.skipped ? answer : {}
  const isText = q.type === 'text'
  // For a short-text question the compose box is the answer; otherwise it is the "in my own words" note.
  const composed = isText ? (current.value ?? '') : (current.text ?? '')
  const composeMax = isText ? q.maxLength : WRITE_OWN_MAX
  const canSend = hasChoice(q, current) || !!current.text?.trim() || q.type === 'rank' || q.type === 'timerange'

  const change: Change = (patch, opts = {}) => {
    const next: Answer = { ...current, ...patch }
    delete next.skipped
    onAnswer(next)
    if (opts.openText) {
      window.setTimeout(() => composeRef.current?.focus(), 50)
      return
    }
    // Tapping a reply sends it, unless they are also typing a note to go with it.
    if (opts.advance && !current.text?.trim()) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = window.setTimeout(() => {
        playSound('send')
        onNext()
      }, reduced ? 150 : 480)
    }
  }

  const send = () => {
    if (!canSend) return
    window.clearTimeout(advanceTimer.current)
    // Rank and time range start with a sensible default; sending accepts it.
    if (!hasChoice(q, current) && !current.text?.trim()) {
      if (q.type === 'rank') onAnswer({ ...current, choice: q.options.map((_, i) => i) })
      if (q.type === 'timerange') onAnswer({ ...current, choice: q.defaultRange })
    }
    playSound('send')
    onNext()
  }

  const me = about.name.trim() || 'Me'
  const timeValue: [number, number] =
    Array.isArray(current.choice) && current.choice.length === 2 ? (current.choice as [number, number]) : q.type === 'timerange' ? q.defaultRange : [9, 12]

  return (
    <ChatShell
      subtitle={`Level ${level.number}: ${level.funName}`}
      logRef={logRef}
      toolbar={
        <>
          <ToolButton icon="Undo2" label="Back" onClick={onBack} />
          <ToolButton icon="Map" label="Level map" onClick={onMap} />
          <ToolButton icon="Info" label="Why?" onClick={() => {
              if (!showWhy) playSound('receive')
              setShowWhy(!showWhy)
            }} pressed={showWhy} />
          <div className="ml-auto flex items-center gap-2 pr-1">
            <span className="hidden text-xs font-semibold text-slate-600 sm:inline">
              <LevelIcon name={level.icon} size={14} className="mr-1 inline align-[-2px]" />
              {index + 1}/{total}
            </span>
            <XpCounter xp={xp} />
          </div>
        </>
      }
      footer={
        <>
          {/* Compose box */}
          <form
            className="chat-compose flex shrink-0 items-stretch gap-2 p-2 sm:p-3"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <div className="relative flex-1">
              <label htmlFor={`compose-${q.id}`} className="sr-only">
                {isText ? q.prompt : 'Or say it in your own words (optional, shown exactly as you write it)'}
              </label>
              <textarea
                ref={composeRef}
                id={`compose-${q.id}`}
                rows={2}
                maxLength={composeMax}
                value={composed}
                placeholder={isText ? (q.placeholder ?? 'Type your answer…') : 'Pick a reply above, or type it in your own words…'}
                onChange={(e) => {
                  window.clearTimeout(advanceTimer.current)
                  change(isText ? { value: e.target.value } : { text: e.target.value })
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                className="chat-input h-full w-full resize-none px-3 py-2 text-[15px]"
              />
              {composed.length > 0 && (
                <span className="pointer-events-none absolute right-2 bottom-1 text-[10px] text-slate-500">
                  {composed.length}/{composeMax}
                  {!isText && ' · +5 XP'}
                </span>
              )}
            </div>
            <div className="flex w-24 flex-col gap-1.5">
              <button type="submit" disabled={!canSend} className="chat-send flex-1 rounded-lg px-3 text-sm font-bold">
                {index + 1 === total ? 'Finish' : 'Send'}
              </button>
              <button
                type="button"
                onClick={() => {
                  window.clearTimeout(advanceTimer.current)
                  playSound('skip')
                  onSkip()
                }}
                className="chat-skip min-h-9 rounded-lg px-3 text-xs font-semibold">
                Skip
              </button>
            </div>
          </form>

          {/* Status bar */}
          <div className="chat-status flex shrink-0 items-center gap-3 px-3 py-1.5 text-[11px] text-slate-600">
            <span className="min-w-28 shrink-0" aria-live="polite">
              {typing ? `${BOT} is typing…` : `Question ${index + 1} of ${total}`}
            </span>
            <ProgressBar value={answeredOverall} max={totalOverall} label={`${answeredOverall} of ${totalOverall} questions answered overall`} />
            <span className="shrink-0">
              {answeredOverall}/{totalOverall} overall
            </span>
          </div>
        </>
      }
    >
      {(index > 0 || shown > 0) && (
        <div className={index === 0 ? 'anim-pop' : undefined}>
          <BotLine>
            Hi{about.name.trim() ? ` ${about.name.trim().split(/\s+/)[0]}` : ''}! Level {level.number}: <strong>{level.funName}</strong>. {level.blurb} {total} quick ones,
            and you can skip any.
          </BotLine>
        </div>
      )}

      {levelQuestions.slice(0, index).map((pq) => (
        <div key={pq.id}>
          <BotLine>{pq.prompt}</BotLine>
          <MeLine name={me} about={about} muted={!answers[pq.id] || !!answers[pq.id]?.skipped}>
            {describeAnswer(pq, answers[pq.id])}
          </MeLine>
        </div>
      ))}

      <div ref={currentRef}>
        {showWhy && (
          <BotLine>
            <strong>Why I ask:</strong> {level.why}
          </BotLine>
        )}
        {typing ? (
          <TypingLine />
        ) : (
          <div className="anim-pop">
            <BotLine>
              <ScreenHeading className="chat-question">{q.prompt}</ScreenHeading>
              {q.source && <span className="mt-1 block text-[11px] font-normal opacity-70">{q.source}</span>}
            </BotLine>
            <Replies q={q} answer={current} onChange={change} timeValue={timeValue} />
          </div>
        )}
      </div>
    </ChatShell>
  )
}




/** The current question's answer options, shown as replies the person can tap. */
function Replies({ q, answer, onChange, timeValue }: { q: Question; answer: Answer; onChange: Change; timeValue: [number, number] }) {
  const wrap = (node: ReactNode, hint?: string) => (
    <div className="chat-replies">
      {hint && <p className="chat-hint">{hint}</p>}
      {node}
    </div>
  )
  switch (q.type) {
    case 'single':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} />, 'Tap a reply')
    case 'thisorthat':
      return wrap(<ReplyList q={q} answer={answer} onChange={onChange} pair />, 'This or that?')
    case 'slider':
      return wrap(<SliderReplies q={q} answer={answer} onChange={onChange} />, 'Tap a reply')
    case 'multi':
      return wrap(<div className="chat-card"><MultiInput q={q} answer={answer} onChange={onChange} /></div>, 'Pick, then press Send')
    case 'rank':
      return wrap(<div className="chat-card"><RankInput q={q} answer={answer} onChange={onChange} /></div>, 'Put them in order, then press Send')
    case 'timerange':
      return wrap(
        <div className="chat-card">
          <TimeRangeInput label={q.prompt} value={timeValue} onChange={(v) => onChange({ choice: v })} />
        </div>,
        'Drag the ends, then press Send',
      )
    case 'quickfire':
      return wrap(<div className="chat-card"><QuickfireInput q={q} answer={answer} onChange={onChange} /></div>)
    case 'text':
      return wrap(null, 'Type your answer in the box below')
  }
}


function ReplyList({ q, answer, onChange, pair }: { q: SingleQuestion | ThisOrThatQuestion; answer: Answer; onChange: Change; pair?: boolean }) {
  return (
    <div role="radiogroup" aria-label={q.prompt} className={pair ? 'grid grid-cols-2 gap-2' : 'flex flex-col items-end gap-2'}>
      {q.options.map((opt, i) => (
        <ReplyButton
          key={opt.label}
          icon={opt.icon}
          selected={answer.choice === i}
          onSelect={() => onChange({ choice: i }, opt.opensText ? { openText: true } : { advance: true })}
        >
          {opt.label}
        </ReplyButton>
      ))}
    </div>
  )
}

function SliderReplies({ q, answer, onChange }: { q: SliderQuestion; answer: Answer; onChange: Change }) {
  return (
    <div role="radiogroup" aria-label={`${q.left} to ${q.right}`} className="flex flex-col items-end gap-2">
      {[0, 1, 2, 3, 4].map((stop) => (
        <ReplyButton key={stop} selected={answer.choice === stop} onSelect={() => onChange({ choice: stop }, { advance: true })}>
          <span className="chat-meter" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((d) => (
              <i key={d} className={d === stop ? 'on' : ''} />
            ))}
          </span>
          {sliderReply(q, stop)}
        </ReplyButton>
      ))}
    </div>
  )
}
