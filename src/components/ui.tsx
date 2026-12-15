import {
  ClipboardList,
  Compass,
  House,
  MessageCircle,
  PartyPopper,
  Shield,
  Star,
  Shuffle,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Y2KIcon } from './Y2KIcon'

export const LEVEL_ICONS: Record<string, LucideIcon> = {
  Target,
  Shuffle,
  Zap,
  MessageCircle,
  TrendingUp,
  Users,
  Compass,
  ClipboardList,
  Shield,
  House,
  PartyPopper,
  Trophy,
}

export function LevelIcon({ name, className, size }: { name: string; className?: string; size?: number }) {
  const Icon = LEVEL_ICONS[name] ?? Target
  return <Icon className={className} size={size} aria-hidden="true" />
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'subtle'

const VARIANTS: Record<Variant, string> = {
  primary:
    'y2k-gloss bg-brand-600 text-white disabled:bg-slate-300 disabled:text-slate-600',
  secondary: 'y2k-chrome bg-white text-brand-800 border disabled:text-slate-400',
  ghost: 'text-slate-700 hover:bg-slate-100 disabled:text-slate-400',
  subtle: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
}

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Moves focus to the screen heading when the screen changes, for keyboard and screen reader users. */
export function ScreenHeading({
  children,
  className = '',
  as: Tag = 'h1',
}: {
  children: ReactNode
  className?: string
  as?: 'h1' | 'h2'
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: false })
  }, [])
  return (
    <Tag ref={ref} tabIndex={-1} className={`outline-none ${className}`}>
      {children}
    </Tag>
  )
}

export function XpCounter({ xp }: { xp: number }) {
  const prev = useRef(xp)
  const [gain, setGain] = useState<{ amount: number; id: number } | null>(null)
  useEffect(() => {
    if (xp > prev.current) setGain({ amount: xp - prev.current, id: Date.now() })
    prev.current = xp
  }, [xp])
  return (
    <div className="relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap y2k-holo rounded-full bg-accent-100 px-3 py-1 text-xs font-bold text-accent-700">
      <Star size={13} fill="currentColor" aria-hidden="true" />
      <span>
        {xp} <span className="font-semibold">XP</span>
      </span>
      {gain && (
        <span key={gain.id} className="anim-float pointer-events-none absolute -top-3 right-1 text-xs font-bold text-accent-700" aria-hidden="true">
          +{gain.amount}
        </span>
      )}
    </div>
  )
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} of ${max}`}
      className="h-2.5 w-full overflow-hidden rounded-full bg-white shadow-[inset_0_1px_2px_rgb(0_0_0/0.15)] ring-1 ring-slate-300"
    >
      <div className="y2k-progress h-full rounded-full bg-brand-500 transition-all duration-300" style={{ width: `${pct}%` }} />
    </div>
  )
}

/** A small live region for status messages like "Copied". */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = (m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), 2600)
  }
  const node = (
    <div aria-live="polite" role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {msg && <div className="anim-pop rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">{msg}</div>}
    </div>
  )
  return { show, node }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function Avatar({ kind, value, name, size = 56 }: { kind: 'initials' | 'icon'; value: string; name: string; size?: number }) {
  if (kind === 'icon') return <Y2KIcon name={value || 'Smile'} size={size} tone="brand" className="rounded-full!" />
  const initials =
    value ||
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') ||
    '?'
  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-brand-600 bg-brand-100 font-bold text-brand-800"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  )
}
