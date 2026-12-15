// Reading a typed answer to "Is this your time zone?", and showing time zones in plain words.

/** Every time zone the browser knows, with `current` first if the list leaves it out. */
export function timezones(current: string): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []
    return list.includes(current) ? list : [current, ...list]
  } catch {
    return [current]
  }
}

/** Zones people know by a country or region name, for a friendlier label than "Asia/Calcutta". */
const LABELS: Record<string, string> = {
  'Asia/Kolkata': 'India (Kolkata)',
  'Asia/Calcutta': 'India (Kolkata)',
  'Asia/Colombo': 'Sri Lanka (Colombo)',
  'Asia/Amman': 'Jordan (Amman)',
  'Asia/Dubai': 'UAE (Dubai)',
  'Asia/Karachi': 'Pakistan (Karachi)',
  'Asia/Dhaka': 'Bangladesh (Dhaka)',
  'Asia/Kathmandu': 'Nepal (Kathmandu)',
  'Asia/Katmandu': 'Nepal (Kathmandu)',
  'Asia/Singapore': 'Singapore',
  'Asia/Hong_Kong': 'Hong Kong',
  'Asia/Shanghai': 'China (Shanghai)',
  'Asia/Tokyo': 'Japan (Tokyo)',
  'Europe/London': 'UK (London)',
  'America/New_York': 'US Eastern (New York)',
  'America/Chicago': 'US Central (Chicago)',
  'America/Denver': 'US Mountain (Denver)',
  'America/Phoenix': 'US Arizona (Phoenix)',
  'America/Los_Angeles': 'US Pacific (Los Angeles)',
  UTC: 'UTC',
  'Etc/UTC': 'UTC',
}

const cityOf = (zone: string) => (zone.split('/').pop() ?? zone).replace(/_/g, ' ')

/** "Asia/Calcutta" → "India (Kolkata)", "Europe/Berlin" → "Berlin (Europe)". */
export function tzLabel(zone: string): string {
  if (LABELS[zone]) return LABELS[zone]
  const parts = zone.split('/')
  if (parts.length < 2) return zone.replace(/_/g, ' ')
  return `${cityOf(zone)} (${parts[0].replace(/_/g, ' ')})`
}

/** The city part on its own, for "Which one: New York, Chicago or Denver?". */
export function tzCity(zone: string): string {
  return LABELS[zone] && !LABELS[zone].includes('(') ? LABELS[zone] : cityOf(zone)
}

// Names people type that aren't in the zone list: countries, abbreviations, big cities and old spellings.
// Each points at one zone (several spellings allowed: the first the browser knows wins) or at a few to choose from.
type Alias = string | string[] | { many: string[] }
const KOLKATA = ['Asia/Kolkata', 'Asia/Calcutta']
const US = { many: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'] }
const ALIASES: Record<string, Alias> = {
  // South Asia, where most of Tilli's schools are
  india: KOLKATA, indian: KOLKATA, ist: KOLKATA, kolkata: KOLKATA, calcutta: KOLKATA, mumbai: KOLKATA, bombay: KOLKATA,
  delhi: KOLKATA, 'new delhi': KOLKATA, bangalore: KOLKATA, bengaluru: KOLKATA, chennai: KOLKATA, madras: KOLKATA,
  hyderabad: KOLKATA, pune: KOLKATA, ahmedabad: KOLKATA, kochi: KOLKATA, goa: KOLKATA, jaipur: KOLKATA, gurgaon: KOLKATA, gurugram: KOLKATA, noida: KOLKATA,
  'sri lanka': 'Asia/Colombo', srilanka: 'Asia/Colombo', slst: 'Asia/Colombo', colombo: 'Asia/Colombo', kandy: 'Asia/Colombo', galle: 'Asia/Colombo', jaffna: 'Asia/Colombo',
  jordan: 'Asia/Amman', amman: 'Asia/Amman',
  pakistan: 'Asia/Karachi', pkt: 'Asia/Karachi', lahore: 'Asia/Karachi', islamabad: 'Asia/Karachi',
  bangladesh: 'Asia/Dhaka', nepal: ['Asia/Kathmandu', 'Asia/Katmandu'], kathmandu: ['Asia/Kathmandu', 'Asia/Katmandu'], npt: ['Asia/Kathmandu', 'Asia/Katmandu'],
  maldives: 'Indian/Maldives', male: 'Indian/Maldives', bhutan: 'Asia/Thimphu',
  // Middle East and Africa
  uae: 'Asia/Dubai', 'united arab emirates': 'Asia/Dubai', 'abu dhabi': 'Asia/Dubai', gst: 'Asia/Dubai',
  saudi: 'Asia/Riyadh', 'saudi arabia': 'Asia/Riyadh', qatar: 'Asia/Qatar', doha: 'Asia/Qatar', kuwait: 'Asia/Kuwait', oman: 'Asia/Muscat',
  egypt: 'Africa/Cairo', kenya: 'Africa/Nairobi', eat: 'Africa/Nairobi', nigeria: 'Africa/Lagos',
  'south africa': 'Africa/Johannesburg', 'cape town': 'Africa/Johannesburg', sast: 'Africa/Johannesburg',
  // Europe
  uk: 'Europe/London', 'united kingdom': 'Europe/London', england: 'Europe/London', britain: 'Europe/London', 'great britain': 'Europe/London',
  scotland: 'Europe/London', wales: 'Europe/London', gmt: 'Europe/London', bst: 'Europe/London', manchester: 'Europe/London', edinburgh: 'Europe/London',
  ireland: 'Europe/Dublin', france: 'Europe/Paris', germany: 'Europe/Berlin', cet: 'Europe/Berlin', cest: 'Europe/Berlin', spain: 'Europe/Madrid',
  italy: 'Europe/Rome', netherlands: 'Europe/Amsterdam', holland: 'Europe/Amsterdam', switzerland: 'Europe/Zurich', sweden: 'Europe/Stockholm', portugal: 'Europe/Lisbon',
  // East Asia and Oceania
  singapore: 'Asia/Singapore', sgt: 'Asia/Singapore', malaysia: 'Asia/Kuala_Lumpur', thailand: 'Asia/Bangkok', vietnam: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'],
  'ho chi minh': ['Asia/Ho_Chi_Minh', 'Asia/Saigon'], hanoi: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'], philippines: 'Asia/Manila', indonesia: 'Asia/Jakarta',
  china: 'Asia/Shanghai', beijing: 'Asia/Shanghai', japan: 'Asia/Tokyo', jst: 'Asia/Tokyo', korea: 'Asia/Seoul', 'south korea': 'Asia/Seoul', kst: 'Asia/Seoul',
  australia: { many: ['Australia/Sydney', 'Australia/Brisbane', 'Australia/Adelaide', 'Australia/Perth'] }, aest: 'Australia/Sydney', awst: 'Australia/Perth',
  'new zealand': 'Pacific/Auckland', nz: 'Pacific/Auckland', nzst: 'Pacific/Auckland', wellington: 'Pacific/Auckland',
  // The Americas
  us: US, usa: US, 'united states': US, america: US,
  canada: { many: ['America/Toronto', 'America/Winnipeg', 'America/Edmonton', 'America/Vancouver'] },
  est: 'America/New_York', edt: 'America/New_York', eastern: 'America/New_York', nyc: 'America/New_York', boston: 'America/New_York',
  washington: 'America/New_York', dc: 'America/New_York', atlanta: 'America/New_York', miami: 'America/New_York', philadelphia: 'America/New_York',
  cst: { many: ['America/Chicago', 'Asia/Shanghai'] }, cdt: 'America/Chicago', central: 'America/Chicago', dallas: 'America/Chicago', houston: 'America/Chicago', austin: 'America/Chicago',
  mst: 'America/Denver', mdt: 'America/Denver', mountain: 'America/Denver',
  pst: 'America/Los_Angeles', pdt: 'America/Los_Angeles', pacific: 'America/Los_Angeles', la: 'America/Los_Angeles', 'san francisco': 'America/Los_Angeles',
  sf: 'America/Los_Angeles', 'bay area': 'America/Los_Angeles', seattle: 'America/Los_Angeles', portland: 'America/Los_Angeles', 'san diego': 'America/Los_Angeles',
  brazil: 'America/Sao_Paulo', mexico: 'America/Mexico_City', argentina: 'America/Argentina/Buenos_Aires',
  // Universal time
  utc: 'UTC', 'universal time': 'UTC', zulu: 'UTC',
}

const YES = new Set([
  'y', 'ya', 'yah', 'yes', 'yess', 'yesss', 'yeah', 'yeh', 'yep', 'yup', 'sure', 'ok', 'okay', 'k', 'correct', 'right', 'true', 'it is', 'yes it is',
  "that's right", 'thats right', "that's correct", 'thats correct', "that's it", 'thats it', 'yes thats right', "yes that's right", 'yes correct', 'yes please', '👍',
])
const NO = new Set(['n', 'no', 'nope', 'nah', 'no it isnt', "no it isn't", 'not really', 'wrong', 'incorrect', 'nope wrong', 'no let me pick', 'no thats wrong', "no that's wrong"])

export type TzReading =
  /** Keep the time zone that was detected. */
  | { kind: 'yes' }
  /** Not that one, and no other given yet. */
  | { kind: 'no' }
  | { kind: 'zone'; zone: string }
  /** Could be any of these. */
  | { kind: 'many'; zones: string[] }
  | { kind: 'unknown' }

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/_/g, ' ')
    .replace(/[.!?,;:()"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Drops "I'm in", "it's", "my time zone is" and the like from the front of an answer. */
const stripLead = (s: string) =>
  s.replace(/^(?:(?:i'm|im|i am|i live|i work|i'm based|im based|i am based|based|we're|were|we are)\s+(?:in|at|near)\s+|(?:it's|its|it is|my time ?zone is|time ?zone is|in)\s+)/, '').trim()

function resolve(alias: Alias, zones: string[]): TzReading {
  if (typeof alias === 'object' && !Array.isArray(alias)) {
    const known = alias.many.filter((z) => zones.includes(z))
    return { kind: 'many', zones: known.length ? known : alias.many }
  }
  const options = Array.isArray(alias) ? alias : [alias]
  return { kind: 'zone', zone: options.find((z) => zones.includes(z)) ?? options[0] }
}

/** Finds the zone for a place, abbreviation or zone name. */
function findZone(s: string, zones: string[]): TzReading {
  if (!s) return { kind: 'unknown' }
  const alias = ALIASES[s] ?? ALIASES[s.replace(/^the /, '')]
  if (alias) return resolve(alias, zones)
  const asId = s.replace(/ ?\/ ?/g, '/').replace(/ /g, '_')
  const exact = zones.find((z) => z.toLowerCase() === asId)
  if (exact) return { kind: 'zone', zone: exact }
  const byCity = zones.filter((z) => cityOf(z).toLowerCase() === s)
  if (byCity.length === 1) return { kind: 'zone', zone: byCity[0] }
  if (byCity.length > 1) return { kind: 'many', zones: byCity.slice(0, 5) }
  if (s.length >= 3) {
    const starts = zones.filter((z) => cityOf(z).toLowerCase().startsWith(s))
    if (starts.length === 1) return { kind: 'zone', zone: starts[0] }
    if (starts.length > 1 && starts.length <= 5) return { kind: 'many', zones: starts }
  }
  return { kind: 'unknown' }
}

/**
 * Reads a typed answer to "Your time zone looks like X. Is that right?": yes, no, or somewhere else, given as a
 * city ("Colombo"), country ("Sri Lanka"), abbreviation ("IST") or zone name ("Asia/Colombo").
 * "No, I'm in London" counts as London.
 */
export function readTimezone(input: string, zones: string[]): TzReading {
  const s = clean(input)
  if (!s) return { kind: 'unknown' }
  if (YES.has(s)) return { kind: 'yes' }
  if (NO.has(s)) return { kind: 'no' }
  const afterNo = s.match(/^(?:no|nope|nah)\s+(?:i'm|im|i am|it's|its|it is)?\s*(.+)$/)
  if (afterNo) {
    const r = findZone(stripLead(afterNo[1].trim()), zones)
    return r.kind === 'unknown' ? { kind: 'no' } : r
  }
  return findZone(stripLead(s), zones)
}

/** "A, B or C". */
export function orList(items: string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`
}
