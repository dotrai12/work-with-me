// Helpers for half-hour time ranges on a 24-hour day, shown in 12-hour AM/PM form.

/** 9 → "9:00 AM", 17.5 → "5:30 PM", 0 or 24 → "12:00 AM", 12 → "12:00 PM". */
export function formatHour(h: number): string {
  let hours = Math.floor(h) % 24
  const mins = Math.round((h - Math.floor(h)) * 60)
  const suffix = hours < 12 ? 'AM' : 'PM'
  hours = hours % 12 || 12
  return `${hours}:${mins.toString().padStart(2, '0')} ${suffix}`
}

export function formatRange([start, end]: [number, number]): string {
  return `${formatHour(start)} – ${formatHour(end)}`
}

export type ParsedTime = { ok: true; hour: number } | { ok: false; reason: 'unreadable' | 'ampm' }

/**
 * Reads a typed time such as "9am", "9:30 PM", "09:00 a.m.", "17:30", "noon" or "midnight" and returns it
 * as hours from midnight, rounded to the nearest half hour. A 1 to 12 hour with no AM or PM is ambiguous,
 * so it asks for one; 0 and 13 to 23 are read as 24-hour times.
 */
export function parseTime(input: string): ParsedTime {
  const s = input.trim().toLowerCase().replace(/\s+/g, ' ')
  if (s === 'noon' || s === 'midday') return { ok: true, hour: 12 }
  if (s === 'midnight') return { ok: true, hour: 0 }
  const m = s.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?|a|p)?$/)
  if (!m) return { ok: false, reason: 'unreadable' }
  let hours = Number(m[1])
  const mins = m[2] ? Number(m[2]) : 0
  if (mins > 59) return { ok: false, reason: 'unreadable' }
  const ampm = m[3]?.[0] as 'a' | 'p' | undefined
  if (ampm) {
    if (hours < 1 || hours > 12) return { ok: false, reason: 'unreadable' }
    if (ampm === 'a' && hours === 12) hours = 0
    if (ampm === 'p' && hours !== 12) hours += 12
  } else if (hours >= 1 && hours <= 12) {
    return { ok: false, reason: 'ampm' }
  } else if (hours > 24 || (hours === 24 && mins > 0)) {
    return { ok: false, reason: 'unreadable' }
  }
  const halfHours = Math.round(mins / 30) / 2
  return { ok: true, hour: hours + halfHours }
}

/** Working hours minus focus hours: when people can best reach me. */
export function reachRanges(work: [number, number], focus?: [number, number] | null): [number, number][] {
  const [ws, we] = work
  if (we <= ws) return []
  if (!focus) return [[ws, we]]
  const [fs, fe] = focus
  const out: [number, number][] = []
  if (fs > ws) out.push([ws, Math.min(fs, we)])
  if (fe < we) out.push([Math.max(fe, ws), we])
  return out.filter(([a, b]) => b - a >= 0.5)
}
