import { toPng } from 'html-to-image'

/** Width of the printed report, in CSS px: it still fits A4 and US Letter if printed on paper. */
const PRINT_WIDTH = 718
const PAGE_STYLE_ID = 'print-page-size'

/**
 * Make the printed page exactly the size of the report, with no margins, so the PDF has no white
 * edges. With no margins, the browser also leaves out its date, title and URL header and footer.
 */
export function fitForPrint(node: HTMLElement) {
  // Measure at the printed width, without the on-screen border, so the page height matches.
  node.classList.add('compact', 'print-measure')
  const height = Math.ceil(node.getBoundingClientRect().height)
  node.classList.remove('print-measure')
  let style = document.getElementById(PAGE_STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = PAGE_STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = `@page { size: ${PRINT_WIDTH}px ${height}px; margin: 0; }`
  // Keep the compact layout and page size until printing is over.
  window.addEventListener(
    'afterprint',
    () => {
      node.classList.remove('compact')
      document.getElementById(PAGE_STYLE_ID)?.remove()
    },
    { once: true },
  )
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
