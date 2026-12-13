/**
 * PWA artifact check.
 *
 * Usage:
 *   pnpm build && pnpm pwa:check
 *   pnpm pwa:check --dir .output/public
 *
 * Verifies the generated manifest, the PNG dimensions, the service worker and
 * the offline fallback. It is read-only and never touches the network.
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

type ManifestIcon = {
  src: string
  sizes?: string
  type?: string
  purpose?: string
}

type ManifestLike = {
  id?: string
  name?: string
  short_name?: string
  start_url?: string
  scope?: string
  display?: string
  theme_color?: string
  background_color?: string
  icons?: ManifestIcon[]
  shortcuts?: Array<{ name?: string; url?: string }>
}

const root = resolve(import.meta.dirname, '..')
const dirArgIndex = process.argv.indexOf('--dir')
const outputDir =
  dirArgIndex >= 0 && process.argv[dirArgIndex + 1]
    ? resolve(process.cwd(), process.argv[dirArgIndex + 1]!)
    : resolve(root, '.output/public')

let failures = 0
let warnings = 0

function fail(message: string): void {
  failures += 1
  console.error(`✗ ${message}`)
}

function warn(message: string): void {
  warnings += 1
  console.warn(`! ${message}`)
}

function ok(message: string): void {
  console.log(`✓ ${message}`)
}

function pngSize(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 24) return null
  const signature = buffer.subarray(0, 8).toString('hex')
  if (signature !== '89504e470d0a1a0a') return null
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function parseSize(sizes: string | undefined): number | null {
  if (!sizes) return null
  const match = /^(\d+)x(\d+)$/.exec(sizes.trim())
  if (!match) return null
  return Number(match[1])
}

async function main(): Promise<void> {
  if (!existsSync(outputDir)) {
    fail(`directorio de salida no encontrado: ${outputDir}`)
    console.error('  Ejecuta `pnpm build` antes de `pnpm pwa:check`.')
    process.exitCode = 1
    return
  }

  const manifestPath = ['manifest.webmanifest', 'manifest.json']
    .map((name) => resolve(outputDir, name))
    .find((candidate) => existsSync(candidate))

  if (!manifestPath) {
    fail('no se encontró manifest.webmanifest en la salida del build')
    process.exitCode = 1
    return
  }

  let manifest: ManifestLike
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as ManifestLike
  } catch (error) {
    fail(`manifest inválido: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
    return
  }

  const required: Array<keyof ManifestLike> = [
    'name',
    'short_name',
    'start_url',
    'scope',
    'display',
    'theme_color',
    'background_color',
    'icons',
  ]
  for (const key of required) {
    if (!manifest[key]) fail(`manifest sin "${key}"`)
  }
  if (manifest.id !== '/') warn('manifest.id distinto de "/"')
  if (manifest.display !== 'standalone') warn('manifest.display no es "standalone"')
  if (!manifest.shortcuts?.length) warn('manifest sin atajos (shortcuts)')

  ok(`manifest legible (${manifest.name ?? 'sin nombre'})`)

  const icons = manifest.icons ?? []
  const byPurpose = (purpose: string) => icons.filter((icon) => (icon.purpose ?? 'any') === purpose)
  const anyIcons = byPurpose('any')
  const maskableIcons = byPurpose('maskable')

  for (const size of [192, 512]) {
    const found = anyIcons.find((icon) => parseSize(icon.sizes) === size)
    if (!found) fail(`manifest sin icono "any" de ${size}×${size}`)
    else ok(`icono any ${size}×${size}: ${found.src}`)
  }
  if (!maskableIcons.some((icon) => parseSize(icon.sizes) === 512)) {
    fail('manifest sin icono maskable de 512×512')
  } else {
    ok('icono maskable 512×512')
  }

  for (const icon of [...anyIcons, ...maskableIcons]) {
    const size = parseSize(icon.sizes)
    if (size === null || icon.type !== 'image/png') continue
    const iconPath = resolve(outputDir, icon.src.replace(/^\//, ''))
    if (!existsSync(iconPath)) {
      fail(`icono declarado inexistente: ${icon.src}`)
      continue
    }
    const dimensions = pngSize(await readFile(iconPath))
    if (!dimensions) {
      fail(`icono no es un PNG válido: ${icon.src}`)
      continue
    }
    if (dimensions.width !== size || dimensions.height !== size) {
      fail(
        `icono ${icon.src} mide ${dimensions.width}×${dimensions.height}; el manifest declara ${size}×${size}`,
      )
    }
  }

  const appleIcon = resolve(outputDir, 'apple-touch-icon.png')
  if (!existsSync(appleIcon)) {
    fail('falta apple-touch-icon.png')
  } else {
    const dimensions = pngSize(await readFile(appleIcon))
    if (!dimensions || dimensions.width !== 180 || dimensions.height !== 180) {
      fail('apple-touch-icon.png no mide 180×180')
    } else {
      ok('apple-touch-icon 180×180')
    }
  }

  const offlinePath = resolve(outputDir, 'offline.html')
  if (!existsSync(offlinePath)) {
    fail('falta offline.html en la salida')
  } else {
    ok('offline.html presente')
  }

  const swPath = resolve(outputDir, 'sw.js')
  if (!existsSync(swPath)) {
    fail('falta sw.js en la salida')
  } else {
    const sw = await readFile(swPath, 'utf8')
    // The module rewrites `.html` entries to clean URLs, so the precache key
    // is `/offline` while the static file stays `public/offline.html`.
    if (!sw.includes('fallbackURL:`/offline`')) {
      fail('sw.js no configura el fallback de navegación a /offline')
    } else {
      ok('sw.js configura el fallback de navegación')
    }
    if (sw.match(/NetworkFirst|CacheFirst|StaleWhileRevalidate/)) {
      fail('sw.js contiene una estrategia de caché no prevista para datos privados')
    } else {
      ok('sw.js no cachea respuestas privadas')
    }
    const precached = [...sw.matchAll(/url:`([^`]+)`/g)].map((match) => match[1]!)
    if (!precached.includes('offline')) {
      fail('sw.js no precarga la página offline')
    } else if (precached.some((url) => /(^|\/)api\/|supabase\.co/.test(url))) {
      fail('sw.js precarga una URL de API/Supabase')
    } else {
      ok(`sw.js precarga solo activos estáticos (${precached.length} entradas)`)
    }
    if (!sw.includes('SKIP_WAITING')) {
      fail('sw.js no escucha SKIP_WAITING: la actualización con prompt no podría aplicarse')
    } else {
      ok('sw.js permite aplicar la actualización desde el prompt')
    }
    if (sw.includes('createHandlerBoundToURL')) {
      fail('sw.js parece tener navigateFallback (createHandlerBoundToURL)')
    } else {
      ok('sw.js no tiene navigateFallback global')
    }
  }

  if (failures > 0) {
    console.error(`\nPWA CHECK FAILED (${failures} error(es), ${warnings} aviso(s))`)
    process.exitCode = 1
    return
  }

  console.log(`\nPWA CHECK OK (${warnings} aviso(s))`)
}

main().catch((error) => {
  console.error('PWA CHECK FAILED:', error)
  process.exitCode = 1
})
