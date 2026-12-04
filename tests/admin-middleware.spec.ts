import { afterEach, describe, expect, it, vi } from 'vitest'

async function middleware(input: { isLoggedIn: boolean; ensureInit: () => Promise<void> }) {
  // o painel volta a usar o próprio login nas chamadas à API
  const auth = Object.assign(input, { useToken: vi.fn() })
  vi.resetModules()
  const navigateTo = vi.fn((path: string) => path)
  vi.stubGlobal('defineNuxtRouteMiddleware', (guard: unknown) => guard)
  vi.stubGlobal('useAuthStore', () => auth)
  vi.stubGlobal('navigateTo', navigateTo)
  const { default: guard } = await import('../middleware/admin')
  return { guard, navigateTo }
}

afterEach(() => vi.unstubAllGlobals())

describe('guard admin durante restauração de sessão', () => {
  it('espera a sessão restaurar antes de decidir o redirecionamento', async () => {
    let restore!: () => void
    const auth: { isLoggedIn: boolean; ensureInit: () => Promise<void> } = { isLoggedIn: false, ensureInit: () => new Promise<void>((resolve) => { restore = resolve }) }
    const { guard, navigateTo } = await middleware(auth)
    const pending = guard({ path: '/admin/users' } as never, {} as never)
    expect(navigateTo).not.toHaveBeenCalled()
    auth.isLoggedIn = true
    restore()
    await pending
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('manda sessão ausente para o login após inicializar', async () => {
    const { guard, navigateTo } = await middleware({ isLoggedIn: false, ensureInit: async () => {} })
    await guard({ path: '/admin/users' } as never, {} as never)
    expect(navigateTo).toHaveBeenCalledWith('/admin/login')
  })

  it('manda usuário autenticado do login para o painel', async () => {
    const { guard, navigateTo } = await middleware({ isLoggedIn: true, ensureInit: async () => {} })
    await guard({ path: '/admin/login' } as never, {} as never)
    expect(navigateTo).toHaveBeenCalledWith('/admin')
  })
})
