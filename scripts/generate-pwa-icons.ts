/**
 * Generates the PNG icons required by the PWA manifest from `public/icon.svg`.
 *
 * Usage:
 *   pnpm pwa:icons
 *
 * It uses the Chromium build that Playwright already installs, so no extra
 * dependency (sharp, resvg, …) is needed. The `any` icons keep transparent
 * corners; the `maskable` and Apple icons paint the brand colour as a full
 * square so Android/iOS never show a transparent/black background.
 */
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

type IconSpec = {
  file: string
  size: number
  /** Percentage of the canvas kept as safe padding around the artwork. */
  padding: number
  background: string | null
}

const ROOT = resolve(import.meta.dirname, '..')
const SVG_PATH = resolve(ROOT, 'public/icon.svg')
const BRAND = '#047857'

const SPECS: IconSpec[] = [
  { file: 'public/icons/icon-192.png', size: 192, padding: 0, background: null },
  { file: 'public/icons/icon-512.png', size: 512, padding: 0, background: null },
  { file: 'public/icons/maskable-512.png', size: 512, padding: 10, background: BRAND },
  { file: 'public/apple-touch-icon.png', size: 180, padding: 8, background: BRAND },
  { file: 'public/favicon-32.png', size: 32, padding: 0, background: null },
]

function buildHtml(svg: string, spec: IconSpec): string {
  const background = spec.background ?? 'transparent'
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { margin: 0; width: 100%; height: 100%; background: ${background}; }
      .canvas { position: absolute; inset: 0; display: grid; place-items: center; padding: ${spec.padding}%; box-sizing: border-box; }
      svg { display: block; width: 100%; height: 100%; }
    </style>
  </head>
  <body><div class="canvas">${svg}</div></body>
</html>`
}

async function main(): Promise<void> {
  const svg = await readFile(SVG_PATH, 'utf8')
  const browser = await chromium.launch()

  try {
    for (const spec of SPECS) {
      const page = await browser.newPage({
        viewport: { width: spec.size, height: spec.size },
        deviceScaleFactor: 1,
      })
      await page.setContent(buildHtml(svg, spec), { waitUntil: 'load' })

      const output = resolve(ROOT, spec.file)
      await mkdir(dirname(output), { recursive: true })
      await page.screenshot({
        path: output,
        omitBackground: spec.background === null,
        clip: { x: 0, y: 0, width: spec.size, height: spec.size },
      })
      await page.close()
      console.log(`✓ ${spec.file} (${spec.size}×${spec.size})`)
    }
  } finally {
    await browser.close()
  }

  console.log('\nIconos generados. Recuerda versionar los PNG de public/.')
}

main().catch((error) => {
  console.error('No se pudieron generar los iconos:', error)
  process.exitCode = 1
})
