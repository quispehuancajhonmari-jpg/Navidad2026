import { describe, expect, it } from 'vitest'
import {
  isPresentationActivePhase,
  resolveInstallCta,
  resolveUpdatePrompt,
  shouldShowInstallPrompt,
} from '../../shared/utils/pwa'

/**
 * Phase 6: PWA update and install policy.
 *
 * The component only renders what these helpers decide, so the rules are
 * tested without mounting Vue: updates are never automatic and the prompt is
 * postponed while the participant is using the roulette.
 */

describe('resolveUpdatePrompt', () => {
  const base = { needRefresh: true, presentationActive: false, dismissed: false }

  it('oculta el aviso cuando no hay versión nueva', () => {
    expect(resolveUpdatePrompt({ ...base, needRefresh: false })).toBe('hidden')
  })

  it('oculta el aviso cuando el usuario lo pospone', () => {
    expect(resolveUpdatePrompt({ ...base, dismissed: true })).toBe('hidden')
  })

  it('muestra el aviso cuando hay versión nueva y no hay ruleta activa', () => {
    expect(resolveUpdatePrompt(base)).toBe('prompt')
  })

  it('aplaza el aviso mientras la ruleta está lista o girando', () => {
    expect(resolveUpdatePrompt({ ...base, presentationActive: true })).toBe('deferred')
  })

  it('el descarte manual gana incluso con la ruleta activa', () => {
    expect(
      resolveUpdatePrompt({ ...base, presentationActive: true, dismissed: true }),
    ).toBe('hidden')
  })
})

describe('shouldShowInstallPrompt', () => {
  const base = { available: true, installed: false, dismissed: false }

  it('muestra el aviso solo si el navegador lo ofrece', () => {
    expect(shouldShowInstallPrompt({ ...base, available: false })).toBe(false)
  })

  it('no lo muestra si la app ya está instalada', () => {
    expect(shouldShowInstallPrompt({ ...base, installed: true })).toBe(false)
  })

  it('no lo muestra si el usuario dijo "ahora no"', () => {
    expect(shouldShowInstallPrompt({ ...base, dismissed: true })).toBe(false)
  })

  it('lo muestra cuando está disponible, no instalada y no se ha descartado', () => {
    expect(shouldShowInstallPrompt(base)).toBe(true)
  })

  it('trata "installed" desconocido como no instalada', () => {
    expect(shouldShowInstallPrompt({ ...base, installed: undefined })).toBe(true)
  })
})

describe('isPresentationActivePhase', () => {
  it.each(['ready', 'spinning'])('considera activa la fase %s', (phase) => {
    expect(isPresentationActivePhase(phase)).toBe(true)
  })

  it.each(['waiting', 'pending', 'revealed', 'failed'])(
    'no considera activa la fase %s',
    (phase) => {
      expect(isPresentationActivePhase(phase)).toBe(false)
    },
  )
})

describe('resolveInstallCta', () => {
  const base = { mounted: true, installed: false, installable: false, android: false }

  it('no muestra nada antes de hidratar', () => {
    expect(resolveInstallCta({ ...base, mounted: false, installable: true })).toBe('hidden')
  })

  it('no muestra nada si la app ya está instalada', () => {
    expect(resolveInstallCta({ ...base, installed: true, installable: true })).toBe('hidden')
  })

  it('ofrece la descarga cuando el prompt nativo está disponible', () => {
    expect(resolveInstallCta({ ...base, installable: true })).toBe('install')
  })

  it('en Android ofrece la ayuda manual si el prompt aún no existe', () => {
    expect(resolveInstallCta({ ...base, android: true })).toBe('help')
  })

  it('en escritorio sin prompt no muestra nada', () => {
    expect(resolveInstallCta(base)).toBe('hidden')
  })

  it('el prompt nativo gana a la ayuda manual', () => {
    expect(resolveInstallCta({ ...base, android: true, installable: true })).toBe('install')
  })
})
