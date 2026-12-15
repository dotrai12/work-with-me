import { describe, expect, it } from 'vitest'
import { orList, readTimezone, tzLabel } from './timezone'

// Chrome still lists the old name Asia/Calcutta; others list Asia/Kolkata. Test both.
const ZONES = [
  'Asia/Calcutta',
  'Asia/Colombo',
  'Asia/Amman',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Argentina/Buenos_Aires',
  'Australia/Sydney',
  'Australia/Perth',
  'UTC',
]
const NEW_ZONES = ZONES.map((z) => (z === 'Asia/Calcutta' ? 'Asia/Kolkata' : z))

describe('readTimezone', () => {
  it('reads yes and no', () => {
    for (const s of ['yes', 'Yes!', 'yep', 'y', "that's right", 'That’s right', 'correct', 'ok']) expect(readTimezone(s, ZONES)).toEqual({ kind: 'yes' })
    for (const s of ['no', 'Nope', 'nah', 'no, let me pick', 'wrong']) expect(readTimezone(s, ZONES)).toEqual({ kind: 'no' })
  })

  it('reads cities, countries and abbreviations', () => {
    expect(readTimezone('Colombo', ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Colombo' })
    expect(readTimezone('sri lanka', ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Colombo' })
    expect(readTimezone('Amman', ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Amman' })
    expect(readTimezone('new york', ZONES)).toEqual({ kind: 'zone', zone: 'America/New_York' })
    expect(readTimezone('PST', ZONES)).toEqual({ kind: 'zone', zone: 'America/Los_Angeles' })
    expect(readTimezone('Buenos Aires', ZONES)).toEqual({ kind: 'zone', zone: 'America/Argentina/Buenos_Aires' })
    expect(readTimezone('utc', ZONES)).toEqual({ kind: 'zone', zone: 'UTC' })
  })

  it('reads India under either spelling the browser uses', () => {
    for (const s of ['IST', 'India', 'Kolkata', 'Calcutta', 'mumbai', 'Bengaluru']) {
      expect(readTimezone(s, ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Calcutta' })
      expect(readTimezone(s, NEW_ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Kolkata' })
    }
  })

  it('reads full zone names, ignoring case and spaces', () => {
    expect(readTimezone('Asia/Colombo', ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Colombo' })
    expect(readTimezone('america / los angeles', ZONES)).toEqual({ kind: 'zone', zone: 'America/Los_Angeles' })
  })

  it('reads a place given with a few words around it', () => {
    expect(readTimezone("I'm in London", ZONES)).toEqual({ kind: 'zone', zone: 'Europe/London' })
    expect(readTimezone('No, I’m in Colombo', ZONES)).toEqual({ kind: 'zone', zone: 'Asia/Colombo' })
    expect(readTimezone('no its berlin', ZONES)).toEqual({ kind: 'zone', zone: 'Europe/Berlin' })
  })

  it('asks which one when a place has several time zones', () => {
    expect(readTimezone('US', ZONES)).toEqual({ kind: 'many', zones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'] })
    expect(readTimezone('Australia', ZONES)).toEqual({ kind: 'many', zones: ['Australia/Sydney', 'Australia/Perth'] })
  })

  it("says so when it can't find a place", () => {
    expect(readTimezone('Atlantis', ZONES)).toEqual({ kind: 'unknown' })
    expect(readTimezone('   ', ZONES)).toEqual({ kind: 'unknown' })
  })
})

describe('tzLabel', () => {
  it('names time zones in plain words', () => {
    expect(tzLabel('Asia/Calcutta')).toBe('India (Kolkata)')
    expect(tzLabel('Asia/Colombo')).toBe('Sri Lanka (Colombo)')
    expect(tzLabel('Europe/Berlin')).toBe('Berlin (Europe)')
    expect(tzLabel('America/Argentina/Buenos_Aires')).toBe('Buenos Aires (America)')
    expect(tzLabel('UTC')).toBe('UTC')
  })

  it('lists choices', () => {
    expect(orList(['A', 'B', 'C'])).toBe('A, B or C')
    expect(orList(['A'])).toBe('A')
  })
})
