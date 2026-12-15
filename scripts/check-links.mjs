// Checks that every reference link on the "About the research" page resolves.
// DOI links are checked at doi.org without following the redirect (publisher
// sites often block automated requests); other links must return 2xx/3xx.
// Usage: npm run check-links
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/config/references.ts', import.meta.url), 'utf8')
const dois = [...src.matchAll(/doi\('([^']+)'\)/g)].map((m) => `https://doi.org/${m[1]}`)
const urls = [...src.matchAll(/url: '(https?:\/\/[^']+)'/g)].map((m) => m[1])
const all = [...dois, ...urls]

const check = async (url) => {
  const isDoi = url.startsWith('https://doi.org/')
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: isDoi ? 'manual' : 'follow', headers: { 'user-agent': 'work-with-me-link-check' } })
      if (res.status >= 200 && res.status < 400) return { url, ok: true, status: res.status }
      if (method === 'GET') return { url, ok: false, status: res.status }
    } catch (e) {
      if (method === 'GET') return { url, ok: false, status: String(e.cause?.code ?? e.message) }
    }
  }
}

const results = []
for (let i = 0; i < all.length; i += 6) results.push(...(await Promise.all(all.slice(i, i + 6).map(check))))
const bad = results.filter((r) => !r.ok)
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.status}  ${r.url}`)
console.log(`\n${results.length - bad.length}/${results.length} links resolve.`)
process.exit(bad.length ? 1 : 0)
