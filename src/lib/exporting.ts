import { toPng } from 'html-to-image'

/** Printable area shared by A4 and US Letter with 10mm margins, in CSS px. */
const PRINT_WIDTH = 718
const PRINT_HEIGHT = 940

/** Scale the profile so it always fits on one printed page. */
export function fitForPrint(node: HTMLElement) {
  node.classList.add('compact', 'print-measure')
  const height = node.scrollHeight
  node.classList.remove('print-measure')
  // Keep the compact layout until printing is over.
  window.addEventListener('afterprint', () => node.classList.remove('compact'), { once: true })
  const zoom = Math.min(1, PRINT_HEIGHT / height)
  node.style.setProperty('--print-zoom', String(Math.floor(zoom * 1000) / 1000))
  return zoom
}

export function printProfile(node: HTMLElement, title: string) {
  fitForPrint(node)
  const prev = document.title
  document.title = title
  window.print()
  window.setTimeout(() => (document.title = prev), 500)
}

export async function downloadPng(node: HTMLElement, filename: string) {
  node.classList.add('export-mode', 'compact')
  try {
    // The on-screen centring margin would otherwise be baked into the capture and clip the right edge.
    const url = await toPng(node, {
      pixelRatio: 2,
      backgroundColor: '#ffffff',
      cacheBust: true,
      width: node.offsetWidth,
      height: node.offsetHeight,
      style: { margin: '0', boxShadow: 'none' },
    })
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  } finally {
    node.classList.remove('export-mode', 'compact')
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'me'

export { PRINT_WIDTH }
