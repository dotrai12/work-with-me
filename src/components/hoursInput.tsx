import { Check, Plus, X } from 'lucide-react'
import type { Block, DayGroup, WorkDays, WorkHours } from '../config/types'
import { playSound } from '../lib/sounds'
import { DAYS_VARY_LABEL, DAY_NAMES, MAX_BLOCKS, blockEnd, blockProblem, dayRange, shortHour } from '../lib/schedule'

// Reply cards for "About you": the work-day chips, and the blocks of a split-shift day.

const HALF_HOURS = Array.from({ length: 48 }, (_, i) => i / 2)

/** A tappable chip that can be on or off. */
function ToggleChip({ on, onToggle, children, label }: { on: boolean; onToggle: () => void; children: string; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={() => {
        playSound('tap')
        onToggle()
      }}
      className={`chat-reply is-chip ${on ? 'is-selected' : ''}`}
    >
      <span>{children}</span>
      {on && <Check size={14} strokeWidth={3} aria-hidden="true" className="shrink-0" />}
    </button>
  )
}

/** "Which days do you usually work?": seven day chips, or "My days change week to week". */
export function WorkDaysInput({ value, onChange, onVaries }: { value: WorkDays; onChange: (wd: WorkDays) => void; onVaries: () => void }) {
  const toggleDay = (d: number) => {
    const on = !value.varies && value.days.includes(d)
    const days = value.varies ? [d] : on ? value.days.filter((x) => x !== d) : [...value.days, d].sort((a, b) => a - b)
    onChange({ ...value, varies: false, days })
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <div role="group" aria-label="Work days" className="flex flex-wrap justify-center gap-1.5">
        {DAY_NAMES.map((name, d) => (
          <ToggleChip key={name} on={!value.varies && value.days.includes(d)} onToggle={() => toggleDay(d)}>
            {name}
          </ToggleChip>
        ))}
      </div>
      <ToggleChip
        on={value.varies}
        onToggle={() => {
          onChange({ ...value, varies: !value.varies })
          if (!value.varies) onVaries()
        }}
      >
        {DAYS_VARY_LABEL}
      </ToggleChip>
    </div>
  )
}

function TimeSelect({ value, onChange, label }: { value: number; onChange: (h: number) => void; label: string }) {
  return (
    <select aria-label={label} value={value % 24} onChange={(e) => onChange(Number(e.target.value))} className="chat-time-select">
      {HALF_HOURS.map((h) => (
        <option key={h} value={h}>
          {shortHour(h)}
        </option>
      ))}
    </select>
  )
}

/** A sensible next block: an hour after the last one ends, three hours long. */
function nextBlock(blocks: Block[]): Block {
  const last = blocks[blocks.length - 1]
  const start = last ? (blockEnd(last) + 1) % 24 : 9
  return [start, (start + 3) % 24]
}

/** Up to three blocks, each a start and a finish. A finish before the start runs past midnight. */
function BlocksEditor({ blocks, onChange, idPrefix }: { blocks: Block[]; onChange: (b: Block[]) => void; idPrefix: string }) {
  const problem = blockProblem(blocks)
  const set = (i: number, part: 0 | 1, h: number) => onChange(blocks.map((b, k) => (k === i ? ((part === 0 ? [h, b[1]] : [b[0], h]) as Block) : b)))
  return (
    <div className="flex flex-col gap-2">
      {blocks.map((b, i) => (
        <div key={i} className={`flex flex-wrap items-center gap-1.5 text-sm ${problem?.index === i ? 'chat-block-bad' : ''}`}>
          <span className="w-16 shrink-0 font-semibold text-slate-700">Block {i + 1}</span>
          <TimeSelect value={b[0]} onChange={(h) => set(i, 0, h)} label={`${idPrefix}block ${i + 1} starts`} />
          <span className="text-slate-600">to</span>
          <TimeSelect value={b[1]} onChange={(h) => set(i, 1, h)} label={`${idPrefix}block ${i + 1} finishes`} />
          {blockEnd(b) > 24 && <span className="text-[11px] text-slate-600">(next day)</span>}
          {blocks.length > 1 && (
            <button
              type="button"
              aria-label={`Remove ${idPrefix}block ${i + 1}`}
              onClick={() => {
                playSound('tap')
                onChange(blocks.filter((_, k) => k !== i))
              }}
              className="chat-icon-btn"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      {problem && (
        <p className="text-[12px] font-semibold text-rose-700" aria-live="polite">
          {problem.message}
        </p>
      )}
      {blocks.length < MAX_BLOCKS && (
        <button
          type="button"
          onClick={() => {
            playSound('tap')
            onChange([...blocks, nextBlock(blocks)])
          }}
          className="chat-reply is-chip self-start"
        >
          <Plus size={14} aria-hidden="true" />
          <span>Add another block?</span>
        </button>
      )}
    </div>
  )
}

/**
 * Split shifts: block 1, then more blocks if they want (up to three). Then "Same hours every working day?" and, if
 * not, a set of blocks for each group of days (e.g. Mon–Thu, Sat).
 */
export function SplitHoursInput({ hours, workDays, onChange }: { hours: WorkHours; workDays: WorkDays; onChange: (h: WorkHours) => void }) {
  const days = workDays.varies || !workDays.days.length ? [0, 1, 2, 3, 4, 5, 6] : workDays.days
  const canVaryByDay = !workDays.varies && workDays.days.length > 1
  const groups = hours.byDay
  const same = !groups

  const setSame = (yes: boolean) => {
    if (yes === same) return
    onChange(yes ? { ...hours, blocks: groups?.[0]?.blocks ?? hours.blocks, byDay: null } : { ...hours, byDay: [{ days: [...days], blocks: hours.blocks }] })
  }
  const setGroups = (g: DayGroup[]) => onChange({ ...hours, byDay: g })

  /** Tapping a day moves it into this group. */
  const moveDay = (gi: number, d: number) => {
    if (!groups) return
    setGroups(groups.map((g, k) => ({ ...g, days: k === gi ? [...new Set([...g.days, d])].sort((a, b) => a - b) : g.days.filter((x) => x !== d) })))
  }
  const removeGroup = (gi: number) => {
    if (!groups) return
    const freed = groups[gi].days
    const rest = groups.filter((_, k) => k !== gi)
    rest[0] = { ...rest[0], days: [...new Set([...rest[0].days, ...freed])].sort((a, b) => a - b) }
    setGroups(rest)
  }

  return (
    <div className="flex flex-col gap-3">
      {same ? (
        <BlocksEditor blocks={hours.blocks} onChange={(blocks) => onChange({ ...hours, blocks })} idPrefix="" />
      ) : (
        groups!.map((g, gi) => (
          <fieldset key={gi} className="chat-day-group">
            <legend className="px-1 text-[12px] font-bold text-accent-700">{g.days.length ? dayRange(g.days) : 'Pick the days'}</legend>
            <div role="group" aria-label={`Days for these hours (set ${gi + 1})`} className="mb-2 flex flex-wrap gap-1">
              {days.map((d) => (
                <ToggleChip key={d} on={g.days.includes(d)} onToggle={() => moveDay(gi, d)} label={`${DAY_NAMES[d]} (set ${gi + 1})`}>
                  {DAY_NAMES[d]}
                </ToggleChip>
              ))}
            </div>
            <BlocksEditor blocks={g.blocks} onChange={(blocks) => setGroups(groups!.map((x, k) => (k === gi ? { ...x, blocks } : x)))} idPrefix={`set ${gi + 1} `} />
            {groups!.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  playSound('tap')
                  removeGroup(gi)
                }}
                className="mt-2 text-[12px] font-semibold text-slate-600 underline"
              >
                Remove these hours
              </button>
            )}
          </fieldset>
        ))
      )}
      {!same && groups!.length < days.length && (
        <button
          type="button"
          onClick={() => {
            playSound('tap')
            setGroups([...groups!, { days: [], blocks: groups![0].blocks.map((b) => [...b] as Block) }])
          }}
          className="chat-reply is-chip self-start"
        >
          <Plus size={14} aria-hidden="true" />
          <span>Different hours on other days</span>
        </button>
      )}
      {!same && <p className="text-[11px] text-slate-600">Tap a day to move it into that set of hours.</p>}
      {canVaryByDay && (
        <div className="flex flex-col items-center gap-1.5 border-t border-dashed border-slate-300 pt-2">
          <p className="text-sm font-semibold text-slate-800">Same hours every working day?</p>
          <div role="radiogroup" aria-label="Same hours every working day?" className="flex gap-2">
            {(['Yes', 'No'] as const).map((label) => {
              const on = label === 'Yes' ? same : !same
              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    playSound('tap')
                    setSame(label === 'Yes')
                  }}
                  className={`chat-reply is-chip ${on ? 'is-selected' : ''}`}
                >
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
