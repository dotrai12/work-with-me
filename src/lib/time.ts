// Helpers for half-hour time ranges on a 24-hour day.

export function formatHour(h: number): string {
  const hours = Math.floor(h) % 24
  const mins = Math.round((h - Math.floor(h)) * 60)
  return `${hours}:${mins.toString().padStart(2, '0')}`
}

export function formatRange([start, end]: [number, number]): string {
  return `${formatHour(start)}–${end === 24 ? '24:00' : formatHour(end)}`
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
