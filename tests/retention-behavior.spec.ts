// @vitest-environment happy-dom
/**
 * SPEC-retenção RF-R7/AC9 — testes COMPORTAMENTAIS (rework t_0fee75d0):
 * componentes Vue montados, mocks de store/API, assert de DOM e chamadas.
 * Substituem a validação por texto-fonte (readFileSync/toContain) do
 * retention.spec.ts no que diz respeito a render, GET/PATCH e rollback.
 */
import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Subscription, Me } from '../lib/account'
import EngagementBanner from '~/components/account/EngagementBanner.vue'
import Assinatura from '~/pages/assinatura.vue'

const { getMock, patchMock, storeMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  patchMock: vi.fn(),
  storeMock: {
    isLoggedIn: true,
    synced: true,
    email: 'teste@agenva.com',
    ensureInit: vi.fn(async () => {}),
    useToken: vi.fn(),
  },
}))

vi.mock('~/lib/api', () => ({
  ApiError: class ApiError extends Error {},
  API_BASE: () => '',
  setTokenGetter: () => {},
  areaOf: () => 'customer',
  api: {
    get: (...a: unknown[]) => getMock(...a),
    patch: (...a: unknown[]) => patchMock(...a),
    post: vi.fn(),
  },
}))

vi.mock('~/stores/customer', () => ({
  useCustomerStore: () => storeMock,
}))

// globais que o Nuxt auto-importa (compilador Nuxt ausente no vitest puro)
let routePath = '/'
const g = globalThis as unknown as Record<string, unknown>
g.useRoute = () => ({ path: routePath })
g.definePageMeta = () => {}
g.useHead = () => {}
g.navigateTo = vi.fn()
g.useCustomerStore = () => storeMock

const base: Subscription = {
  status: 'active',
  plan: 'monthly',
  paid_until: '2027-01-10T15:00:00.000Z',
  price_cents: 6499,
  regular_cents: 6499,
  promo_cycles: null,
  installments: null,
  overdue: false,
  grace_until: null,
  canceled: false,
  can_pay: false,
  can_cancel: true,
  payments: [],
}

const me: Me = {
  email: 'teste@agenva.com',
  retention_opt_in: false,
} as unknown as Me

const NuxtLink = {
  props: ['to'],
  template: '<a :href="typeof to === \'string\' ? to : to?.path"><slot /></a>',
}

beforeEach(() => {
  getMock.mockReset()
  patchMock.mockReset()
  routePath = '/'
  storeMock.isLoggedIn = true
  storeMock.ensureInit.mockClear()
  storeMock.useToken.mockClear()
})

describe('EngagementBanner — comportamento montado (AC9)', () => {
  const mountBanner = () =>
    mount(EngagementBanner, {
      global: { components: { NuxtLink } },
    })

  it('logado pilot → banner visível com situação e link /assinatura', async () => {
    getMock.mockResolvedValue({ ...base, status: 'pilot' })
    const w = mountBanner()
    await flushPromises()
    const el = w.find('[data-testid="engagement-banner"]')
    expect(el.exists()).toBe(true)
    expect(el.text()).toContain('período gratuito')
    const link = el.find('a')
    expect(link.attributes('href')).toBe('/assinatura')
    expect(link.text()).toBe('Minha assinatura')
    expect(getMock).toHaveBeenCalledWith('/v1/billing/subscription')
  })

  it('banner visível → link de ajuda para /conta/chamados (AC-S6)', async () => {
    getMock.mockResolvedValue({ ...base, status: 'pilot' })
    const w = mountBanner()
    await flushPromises()
    const help = w.find('[data-testid="engagement-banner"] a[href="/conta/chamados"]')
    expect(help.exists()).toBe(true)
    expect(help.text()).toBe('Precisa de ajuda? Fale com a gente')
  })

  it('banner oculto → sem link de ajuda', async () => {
    getMock.mockResolvedValue(base)
    const w = mountBanner()
    await flushPromises()
    expect(w.find('a[href="/conta/chamados"]').exists()).toBe(false)
  })

  it('logado active → sem banner', async () => {
    getMock.mockResolvedValue(base)
    const w = mountBanner()
    await flushPromises()
    expect(w.find('[data-testid="engagement-banner"]').exists()).toBe(false)
  })

  it('GET falha → banner oculto (site público nunca quebra)', async () => {
    getMock.mockRejectedValue(new Error('500'))
    const w = mountBanner()
    await flushPromises()
    expect(w.find('[data-testid="engagement-banner"]').exists()).toBe(false)
  })

  it('deslogado → não consulta a assinatura', async () => {
    storeMock.isLoggedIn = false
    const w = mountBanner()
    await flushPromises()
    expect(getMock).not.toHaveBeenCalled()
    expect(w.find('[data-testid="engagement-banner"]').exists()).toBe(false)
  })

  it('na própria /assinatura → sem banner', async () => {
    routePath = '/assinatura'
    getMock.mockResolvedValue({ ...base, status: 'pilot' })
    const w = mountBanner()
    await flushPromises()
    expect(w.find('[data-testid="engagement-banner"]').exists()).toBe(false)
  })
})

describe('/assinatura — checkbox de e-mails (AC9)', () => {
  const mountPage = () =>
    mount(Assinatura, {
      global: {
        components: { NuxtLink },
        config: { warnHandler: () => {} },
      },
    })

  const findCheckbox = (w: ReturnType<typeof mountPage>) =>
    w.find('input[type="checkbox"]')

  beforeEach(() => {
    getMock.mockImplementation(async (path: string) => {
      if (path === '/v1/me') return { ...me }
      return { ...base }
    })
  })

  it('GET /me hidrata o checkbox', async () => {
    const w = mountPage()
    await flushPromises()
    const cb = findCheckbox(w)
    expect(cb.exists()).toBe(true)
    expect((cb.element as HTMLInputElement).checked).toBe(false)
    expect(getMock).toHaveBeenCalledWith('/v1/me')
  })

  it('marcar dispara PATCH /v1/me com body exato', async () => {
    const w = mountPage()
    await flushPromises()
    patchMock.mockResolvedValue({})
    const cb = findCheckbox(w)
    await cb.setValue(true)
    await flushPromises()
    expect(patchMock).toHaveBeenCalledTimes(1)
    expect(patchMock).toHaveBeenCalledWith('/v1/me', {
      retention_opt_in: true,
    })
    expect((cb.element as HTMLInputElement).checked).toBe(true)
  })

  it('PATCH falha → reverte checkbox + erro humano role=alert', async () => {
    const w = mountPage()
    await flushPromises()
    patchMock.mockRejectedValue(new Error('500'))
    const cb = findCheckbox(w)
    await cb.setValue(true)
    await flushPromises()
    expect((cb.element as HTMLInputElement).checked).toBe(false)
    const alerts = w.findAll('[role="alert"]')
    const pref = alerts.map(a => a.text()).join('\n')
    expect(pref).toContain('Não foi possível salvar sua preferência')
  })

  it('GET /me inicial com opt-in true mantém checkbox marcado', async () => {
    getMock.mockImplementation(async (path: string) => {
      if (path === '/v1/me') return { ...me, retention_opt_in: true }
      return { ...base }
    })
    const w = mountPage()
    await flushPromises()
    expect((findCheckbox(w).element as HTMLInputElement).checked).toBe(true)
  })
})
