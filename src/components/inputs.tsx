import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, Timer, TimerOff } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { SLIDER_STOP_LABELS } from '../config/questions'
import type {
  Answer,
  MultiQuestion,
  Option,
  QuickfireQuestion,
  RankQuestion,
  ShortTextQuestion,
  SingleQuestion,
  SliderQuestion,
  ThisOrThatQuestion,
} from '../config/types'
import { formatHour, formatRange } from '../lib/time'
import { Button, prefersReducedMotion } from './ui'

type Change = (patch: Partial<Answer>, opts?: { advance?: boolean; openText?: boolean }) => void

function OptionCard({
  option,
  selected,
  onSelect,
  role = 'radio',
  large,
}: {
  option: Option
  selected: boolean
  onSelect: () => void
  role?: 'radio' | 'checkbox'
  large?: boolean
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onSelect}
      className={`group flex w-full items-center gap-3 rounded-2xl border-2 px-4 text-left transition-all ${
        large ? 'min-h-32 flex-col justify-center py-5 text-center' : 'min-h-16 py-3'
      } ${
        selected
          ? 'border-brand-600 bg-brand-50 shadow-sm'
          : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/50'
      }`}
    >
      {option.icon && (
        <span className={`${large ? 'text-4xl' : 'text-2xl'} leading-none`} aria-hidden="true">
          {option.icon}
        </span>
      )}
      <span className={`flex-1 font-medium text-slate-800 ${large ? 'text-base' : 'text-[15px]'}`}>{option.label}</span>
      {!large && (
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
            selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 text-transparent'
          }`}
        >
          ✓
        </span>
      )}
    </button>
  )
}

export function SingleInput({ q, answer, onChange }: { q: SingleQuestion; answer?: Answer; onChange: Change }) {
  return (
    <div role="radiogroup" aria-label={q.prompt} className="grid gap-2.5">
      {q.options.map((opt, i) => (
        <OptionCard
          key={opt.label}
          option={opt}
          selected={answer?.choice === i}
          onSelect={() => onChange({ choice: i }, opt.opensText ? { openText: true } : { advance: true })}
        />
      ))}
    </div>
  )
}

export function ThisOrThatInput({ q, answer, onChange }: { q: ThisOrThatQuestion; answer?: Answer; onChange: Change }) {
  return (
    <div role="radiogroup" aria-label={q.prompt} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
      <OptionCard large option={q.options[0]} selected={answer?.choice === 0} onSelect={() => onChange({ choice: 0 }, { advance: true })} />
      <span className="text-sm font-bold uppercase text-slate-500" aria-hidden="true">
        or
      </span>
      <OptionCard large option={q.options[1]} selected={answer?.choice === 1} onSelect={() => onChange({ choice: 1 }, { advance: true })} />
    </div>
  )
}

export function SliderInput({ q, answer, onChange }: { q: SliderQuestion; answer?: Answer; onChange: Change }) {
  const value = typeof answer?.choice === 'number' ? answer.choice : null
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const stopName = (i: number) =>
    i === 2 ? SLIDER_STOP_LABELS[2] : `${SLIDER_STOP_LABELS[i]}: ${i < 2 ? q.left : q.right}`

  const onKey = (e: KeyboardEvent) => {
    const cur = value ?? 2
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(4, cur + 1)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, cur - 1)
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = 4
    if (next !== null) {
      e.preventDefault()
      onChange({ choice: next })
      refs.current[next]?.focus()
    }
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-4 text-[15px] font-semibold text-slate-800">
        <p className="rounded-xl bg-brand-50 p-3">{q.left}</p>
        <p className="rounded-xl bg-brand-50 p-3 text-right">{q.right}</p>
      </div>
      <div role="radiogroup" aria-label={`${q.left} to ${q.right}`} onKeyDown={onKey} className="relative px-1">
        <div className="absolute inset-x-[10%] top-5 h-1.5 rounded-full bg-slate-200" aria-hidden="true" />
        <div className="relative grid grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => {
            const selected = value === i
            const size = i === 2 ? 'h-8 w-8' : i === 0 || i === 4 ? 'h-10 w-10' : 'h-9 w-9'
            return (
              <div key={i} className="flex flex-col items-center gap-2">
                <button
                  ref={(el) => {
                    refs.current[i] = el
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={stopName(i)}
                  tabIndex={value === null ? (i === 2 ? 0 : -1) : selected ? 0 : -1}
                  onClick={() => onChange({ choice: i }, { advance: true })}
                  className={`flex h-11 w-11 items-center justify-center rounded-full`}
                >
                  <span
                    className={`${size} rounded-full border-[3px] transition-all ${
                      selected ? 'scale-110 border-brand-700 bg-brand-600 shadow-md' : 'border-slate-300 bg-white hover:border-brand-500'
                    }`}
                  />
                </button>
                <span className={`text-center text-[11px] leading-tight ${selected ? 'font-bold text-brand-800' : 'text-slate-600'}`} aria-hidden="true">
                  {SLIDER_STOP_LABELS[i]}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-slate-700" aria-live="polite">
        {value === null ? 'Tap a point on the line.' : <>Selected: <strong>{stopName(value)}</strong></>}
      </p>
    </div>
  )
}

export function MultiInput({ q, answer, onChange }: { q: MultiQuestion; answer?: Answer; onChange: Change }) {
  const selected = Array.isArray(answer?.choice) ? (answer!.choice as number[]) : []
  const atMax = q.max !== undefined && selected.length >= q.max
  const toggle = (i: number) => {
    if (selected.includes(i)) onChange({ choice: selected.filter((x) => x !== i) })
    else if (!atMax) onChange({ choice: [...selected, i] })
  }
  return (
    <div>
      <p className="mb-3 text-sm text-slate-600" aria-live="polite">
        {q.max ? `Pick up to ${q.max}. ${selected.length} of ${q.max} picked.` : `Pick as many as you like. ${selected.length} picked.`}
      </p>
      <div role="group" aria-label={q.prompt} className="flex flex-wrap gap-2">
        {q.options.map((opt, i) => {
          const on = selected.includes(i)
          const disabled = !on && atMax
          return (
            <button
              key={opt.label}
              type="button"
              role="checkbox"
              aria-checked={on}
              aria-disabled={disabled}
              onClick={() => toggle(i)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors ${
                on
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : disabled
                    ? 'border-slate-200 bg-slate-50 text-slate-400'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300'
              }`}
            >
              {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
              {opt.label}
              {on && <span aria-hidden="true">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SortableRow({
  id,
  option,
  index,
  total,
  top,
  move,
}: {
  id: number
  option: Option
  index: number
  total: number
  top: number
  move: (from: number, to: number) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const inTop = index < top
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-2xl border-2 bg-white p-2 pl-1 ${isDragging ? 'z-10 border-brand-500 shadow-lg' : inTop ? 'border-brand-300' : 'border-slate-200'}`}
    >
      <button
        type="button"
        className="flex h-11 w-9 cursor-grab touch-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
        aria-label={`Drag to reorder ${option.label}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={20} aria-hidden="true" />
      </button>
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${inTop ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
        aria-hidden="true"
      >
        {index + 1}
      </span>
      <span className="text-xl" aria-hidden="true">
        {option.icon}
      </span>
      <span className="flex-1 text-[15px] font-medium">{option.label}</span>
      <button
        type="button"
        onClick={() => move(index, index - 1)}
        disabled={index === 0}
        aria-label={`Move ${option.label} up`}
        className="flex h-11 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
      >
        <ChevronUp size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => move(index, index + 1)}
        disabled={index === total - 1}
        aria-label={`Move ${option.label} down`}
        className="flex h-11 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
      >
        <ChevronDown size={20} aria-hidden="true" />
      </button>
    </li>
  )
}

export function RankInput({ q, answer, onChange }: { q: RankQuestion; answer?: Answer; onChange: Change }) {
  const order = Array.isArray(answer?.choice) && answer!.choice.length === q.options.length ? (answer!.choice as number[]) : q.options.map((_, i) => i)
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return
    onChange({ choice: arrayMove(order, from, to) })
  }
  // dnd-kit ids must be truthy, so each row's id is its option index plus one.
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    move(order.indexOf((e.active.id as number) - 1), order.indexOf((e.over.id as number) - 1))
  }
  return (
    <div>
      <p className="mb-3 text-sm text-slate-600">Drag, or use the arrows. Your top {q.top} go on your profile.</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order.map((i) => i + 1)} strategy={verticalListSortingStrategy}>
          <ol className="grid gap-2" aria-label={q.prompt}>
            {order.map((optIndex, pos) => (
              <SortableRow key={optIndex} id={optIndex + 1} option={q.options[optIndex]} index={pos} total={order.length} top={q.top} move={move} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  )
}

export function TimeRangeInput({
  value,
  onChange,
  label,
}: {
  value: [number, number]
  onChange: (v: [number, number]) => void
  label: string
}) {
  const [start, end] = value
  const pct = (h: number) => `${(h / 24) * 100}%`
  return (
    <div>
      <p className="mb-2 text-center text-2xl font-bold text-brand-800" aria-live="polite">
        {formatRange(value)}
      </p>
      <div className="range-dual">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-slate-200" aria-hidden="true" />
        <div
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-brand-500"
          style={{ left: pct(start), width: `calc(${pct(end)} - ${pct(start)})` }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={24}
          step={0.5}
          value={start}
          aria-label={`${label}: start time`}
          aria-valuetext={formatHour(start)}
          onChange={(e) => onChange([Math.min(Number(e.target.value), end - 0.5), end])}
        />
        <input
          type="range"
          min={0}
          max={24}
          step={0.5}
          value={end}
          aria-label={`${label}: end time`}
          aria-valuetext={end === 24 ? '24:00' : formatHour(end)}
          onChange={(e) => onChange([start, Math.max(Number(e.target.value), start + 0.5)])}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{h === 24 ? '24:00' : formatHour(h)}</span>
        ))}
      </div>
    </div>
  )
}

export function ShortTextInput({ q, answer, onChange }: { q: ShortTextQuestion; answer?: Answer; onChange: Change }) {
  const v = answer?.value ?? ''
  return (
    <div>
      <label htmlFor={`txt-${q.id}`} className="sr-only">
        {q.prompt}
      </label>
      <input
        id={`txt-${q.id}`}
        type="text"
        maxLength={q.maxLength}
        value={v}
        placeholder={q.placeholder}
        onChange={(e) => onChange({ value: e.target.value })}
        className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-base focus:border-brand-500 focus:outline-none"
      />
      <p className="mt-1 text-right text-xs text-slate-500">
        {v.length}/{q.maxLength}
      </p>
    </div>
  )
}

export function QuickfireInput({ q, answer, onChange }: { q: QuickfireQuestion; answer?: Answer; onChange: Change }) {
  const existing = Array.isArray(answer?.choice) ? (answer!.choice as (number | null)[]) : null
  const [picks, setPicks] = useState<(number | null)[]>([])
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [timerOn, setTimerOn] = useState(!prefersReducedMotion())
  const [remaining, setRemaining] = useState(q.secondsPerPair)
  const index = picks.length
  const pair = q.pairs[index]

  const record = (pick: number | null) => {
    const next = [...picks, pick]
    setPicks(next)
    setRemaining(q.secondsPerPair)
    if (next.length === q.pairs.length) {
      setPlaying(false)
      onChange({ choice: next })
    }
  }

  useEffect(() => {
    if (!playing || !timerOn) return
    if (remaining <= 0) {
      record(null)
      return
    }
    const t = window.setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, timerOn, remaining])

  if (!playing && !started && !existing) {
    return (
      <div className="rounded-2xl bg-brand-50 p-6 text-center">
        <p className="text-[15px] text-slate-700">
          {q.pairs.length} quick pairs. Tap the one you prefer{timerOn ? `; you get ${q.secondsPerPair} seconds each, with no penalty for running out` : ''}.
        </p>
        <div className="mt-4 flex flex-col items-center gap-2">
          <Button
            onClick={() => {
              setStarted(true)
              setPlaying(true)
            }}
          >
            Ready, go!
          </Button>
          <button
            type="button"
            onClick={() => setTimerOn((t) => !t)}
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium text-brand-800 hover:bg-white"
            aria-pressed={!timerOn}
          >
            {timerOn ? <TimerOff size={16} aria-hidden="true" /> : <Timer size={16} aria-hidden="true" />}
            {timerOn ? 'Play without a timer' : 'Use the timer'}
          </button>
        </div>
      </div>
    )
  }

  if (!playing) {
    const shown = started ? picks : (existing ?? picks)
    return (
      <div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {q.pairs.map((p, i) => {
            const pick = shown[i]
            const opt = pick === null || pick === undefined ? null : p[pick]
            return (
              <li key={i} className="rounded-xl border border-slate-200 bg-white p-3 text-center text-sm">
                {opt ? (
                  <>
                    <span className="text-2xl" aria-hidden="true">
                      {opt.icon}
                    </span>
                    <div className="font-semibold">{opt.label}</div>
                  </>
                ) : (
                  <div className="text-slate-500">
                    {p[0].label} or {p[1].label}? <br />
                    <em>Out of time</em>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <div className="mt-3 text-center">
          <Button
            variant="ghost"
            onClick={() => {
              setPicks([])
              setRemaining(q.secondsPerPair)
              setPlaying(true)
            }}
          >
            Play again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-sm text-slate-600">
        <span>
          Pair {index + 1} of {q.pairs.length}
        </span>
        <button
          type="button"
          onClick={() => setTimerOn((t) => !t)}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 font-medium text-brand-800 hover:bg-brand-50"
          aria-pressed={!timerOn}
        >
          {timerOn ? <TimerOff size={16} aria-hidden="true" /> : <Timer size={16} aria-hidden="true" />}
          {timerOn ? 'Turn off timer' : 'Turn on timer'}
        </button>
      </div>
      {timerOn && (
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div className="h-full bg-accent-500 transition-all duration-1000 ease-linear" style={{ width: `${(remaining / q.secondsPerPair) * 100}%` }} />
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {pair[0].label} or {pair[1].label}?{timerOn ? ` ${remaining} seconds.` : ''}
      </p>
      <div key={index} className="anim-pop grid grid-cols-[1fr_auto_1fr] items-center gap-3" role="group" aria-label={`${pair[0].label} or ${pair[1].label}`}>
        <OptionCard large role="radio" option={pair[0]} selected={false} onSelect={() => record(0)} />
        <span className="text-sm font-bold uppercase text-slate-500" aria-hidden="true">
          or
        </span>
        <OptionCard large role="radio" option={pair[1]} selected={false} onSelect={() => record(1)} />
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">No penalty for running out of time.</p>
    </div>
  )
}
