// Text versions of the profile: Markdown (Notion, Confluence, GitHub) and plain
// text (chat, email). Free text is included exactly as written.

import type { ProfileModel } from './profile'
import { tzLabel } from './timezone'

const FOOTER = 'Preferences, not a test. They change over time, so ask me.'

function headerLines(p: ProfileModel) {
  const a = p.about
  const who = [a.role, a.team].filter(Boolean).join(', ')
  const lines = [who, a.pronouns ? `Pronouns: ${a.pronouns}` : '', `Time zone: ${tzLabel(a.timezone)}`]
  if (p.workDays) lines.push(`${p.workDays}${p.shortWeek ? ` (${p.shortWeek})` : ''}`)
  if (p.workHours) lines.push(`Working hours: ${p.workHours}${p.hoursNote ? `, in my words: "${p.hoursNote}"` : ''}`)
  if (p.outsideHours) lines.push(`Outside my hours: ${p.outsideHours}`)
  if (p.focusHours) lines.push(`Focus hours: ${p.focusHours}`)
  if (p.reachHours) lines.push(`Best hours to reach me: ${p.reachHours}`)
  return lines.filter(Boolean)
}

function dimText(d: ProfileModel['cards'][number]['dims'][number]) {
  if (d.ownWords) return `${d.name}: in my words, "${d.ownWords.join(' / ')}"`
  return `${d.name}: ${d.label} (${d.poleA} ↔ ${d.poleB})`
}

export function toMarkdown(p: ProfileModel, link?: string): string {
  const out: string[] = []
  out.push(`# How to work with ${p.about.name || 'me'}`, '')
  out.push(headerLines(p).map((l) => `- ${l}`).join('\n'), '')
  if (p.workStyle) out.push(`**My work style in one line:** ${p.workStyle}.`, '')
  if (p.tips.length) {
    out.push('## My top tips for working with me', '')
    p.tips.forEach((t, i) => out.push(`${i + 1}. **${t.title}.** ${t.text}`))
    out.push('')
  }
  for (const c of p.cards) {
    out.push(`## ${c.title}`, '')
    for (const d of c.dims) out.push(`- ${dimText(d)}`)
    for (const t of c.tags) out.push(`- ${t.label}: ${t.items.map((i) => i.label).join(', ')}`)
    for (const n of c.notes) out.push(`- In my words: "${n}"`)
    if (c.footnote) out.push('', `_${c.footnote}_`)
    out.push('')
  }
  if (p.fun) {
    const f = p.fun
    out.push('## Fun corner', '')
    if (f.hobbies.length) out.push(`- Hobbies: ${f.hobbies.map((h) => h.label).join(', ')}`)
    if (f.thisOrThat.length) out.push(`- This or that: ${f.thisOrThat.map((h) => h.label).join(', ')}`)
    if (f.snack) out.push(`- Go-to snack: ${f.snack.label}`)
    if (f.talent) out.push(`- Hidden talent: ${f.talent.label}`)
    if (f.funFact) out.push(`- Fun fact: ${f.funFact}`)
    if (f.askMe) out.push(`- Ask me about: ${f.askMe}`)
    for (const n of f.notes) out.push(`- In my words: "${n}"`)
    out.push('')
  }
  out.push('---', `_${FOOTER}_${link ? ` [Open the full profile](${link})` : ''}`)
  return out.join('\n')
}

export function toPlainText(p: ProfileModel, link?: string): string {
  const out: string[] = []
  out.push(`HOW TO WORK WITH ${(p.about.name || 'me').toUpperCase()}`)
  out.push(headerLines(p).join(' · '), '')
  if (p.workStyle) out.push(`${p.workStyle}.`, '')
  if (p.tips.length) {
    out.push('Top tips for working with me:')
    p.tips.forEach((t, i) => out.push(`${i + 1}. ${t.title}. ${t.text}`))
    out.push('')
  }
  for (const c of p.cards) {
    out.push(`${c.title.toUpperCase()}`)
    for (const d of c.dims) out.push(`• ${dimText(d)}`)
    for (const t of c.tags) out.push(`• ${t.label}: ${t.items.map((i) => i.label).join(', ')}`)
    for (const n of c.notes) out.push(`• In my words: "${n}"`)
    out.push('')
  }
  if (p.fun) {
    const f = p.fun
    out.push('FUN CORNER')
    if (f.hobbies.length) out.push(`• Hobbies: ${f.hobbies.map((h) => h.label).join(', ')}`)
    if (f.thisOrThat.length) out.push(`• This or that: ${f.thisOrThat.map((h) => h.label).join(', ')}`)
    if (f.snack) out.push(`• Go-to snack: ${f.snack.label}`)
    if (f.talent) out.push(`• Hidden talent: ${f.talent.label}`)
    if (f.funFact) out.push(`• Fun fact: ${f.funFact}`)
    if (f.askMe) out.push(`• Ask me about: ${f.askMe}`)
    for (const n of f.notes) out.push(`• In my words: "${n}"`)
    out.push('')
  }
  out.push(FOOTER)
  if (link) out.push(link)
  return out.join('\n')
}
