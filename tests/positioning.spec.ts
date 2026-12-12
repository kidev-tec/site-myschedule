/**
 * SPEC-site-posicionamento v1.0.0 — ACs 1-8 (RF-P1..P10).
 * Reposicionamento comercial fase 1: beleza, estética e bem-estar.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { site } from '../data/site'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

const SEGMENTOS_FUTUROS = [
  'Veterinária',
  'veterinaria',
  'Pet shop',
  'pet',
  'Banho e Tosa',
  'banho-tosa',
  'Odontologia',
  'odontologia',
  'Medicina',
  'medicina',
  'Mecânica',
  'mecanica',
  'Estética Automotiva',
  'estetica-automotiva',
  'multi-segmento',
  'Um app, todos os segmentos',
  'Da beleza à mecânica',
]

const SEGMENTOS_FUTUROS_PUBLICOS = [
  'veterinaria',
  'banho-tosa',
  'odontologia',
  'medicina',
  'mecanica',
  'estetica-automotiva',
  'multi-segmento',
  'Um app, todos os segmentos',
  'Da beleza à mecânica',
  '559892093812',
  '98 9209-3812',
]

describe('AC-1/AC-2 — hero e cards (RF-P2/P3)', () => {
  it('hero tem eyebrow, título e descrição do novo posicionamento', () => {
    expect(site.hero.eyebrow).toBe('BELEZA, ESTÉTICA E BEM-ESTAR')
    expect(site.hero.title).toBe('Organize seus atendimentos em uma só agenda.')
    expect(site.hero.subtitle).toContain('autônomo ou MEI')
    expect(site.hero.subtitle).toContain('salões de beleza')
    expect(site.hero.subtitle).toContain('bem-estar')
  })

  it('exatamente 5 cards públicos, na ordem aprovada', () => {
    expect(site.segments.map((s) => s.title)).toEqual([
      'Autônomos e MEIs da beleza',
      'Salões de beleza',
      'Barbearias',
      'Estética',
      'Bem-estar',
    ])
  })

  it('nenhum segmento futuro na comunicação comercial (dados)', () => {
    const json = JSON.stringify(site)
    for (const termo of SEGMENTOS_FUTUROS) {
      expect(json, `termo proibido presente: ${termo}`).not.toContain(termo)
    }
  })

  it('nenhum segmento futuro nem número antigo nas superfícies públicas', () => {
    const surfaces = [
      'components/SegmentsCarousel.vue',
      'components/HeroSection.vue',
      'components/SiteHeader.vue',
      'components/SiteFooter.vue',
      'components/FaqSection.vue',
      'components/DownloadCta.vue',
      'pages/index.vue',
      'content/legal/privacidade.md',
      'content/legal/termos.md',
    ]
    for (const f of surfaces) {
      const src = read(f)
      for (const termo of SEGMENTOS_FUTUROS_PUBLICOS) {
        expect(src, `${f} contém termo proibido: ${termo}`).not.toContain(termo)
      }
    }
  })
})

describe('AC-2/AC-3 — correspondência card ↔ fotografia (RF-P3)', () => {
  it('cada card aponta para o asset dedicado correto e o arquivo existe', () => {
    const esperados = [
      '/segments/autonomos-meis-beleza.webp',
      '/segments/saloes-beleza.webp',
      '/segments/barbearias.webp',
      '/segments/estetica.webp',
      '/segments/bem-estar.webp',
    ]
    expect(site.segments.map((s) => s.image)).toEqual(esperados)
    for (const img of esperados) {
      expect(existsSync(resolve(root, `public${img}`)), `asset ausente: ${img}`).toBe(true)
    }
  })

  it('assets antigos preservados (não removidos)', () => {
    for (const antigo of [
      'estetica-beleza.webp',
      'barbearia.webp',
      'autonoma-hero.webp',
    ]) {
      expect(existsSync(resolve(root, `public/segments/${antigo}`)), `asset antigo removido: ${antigo}`).toBe(true)
    }
  })
})

describe('AC-4 — e-mail confirmado publicado (RF-P5, confirmação 08/12)', () => {
  it('contact.email oficial presente', () => {
    expect(site.contact.email).toBe('atendimento@agenva.app.br')
  })

  it('rodapé expõe o e-mail com mailto acessível', () => {
    const src = read('components/SiteFooter.vue')
    expect(src).toContain('mailto:${site.contact.email}')
    expect(src).toContain("site.contact.email")
  })
})

describe('AC-3/AC-5 — WhatsApp centralizado (RF-P4)', () => {
  it('fonte única com o número novo', () => {
    expect(site.contact.whatsappUrl).toBe('https://wa.me/5513997870601')
    expect(site.contact.whatsappLabel).toBe('(13) 99787-0601')
  })

  it('nenhum número antigo em qualquer arquivo público do repo', () => {
    const surfaces = [
      'data/site.ts',
      'components/SiteHeader.vue',
      'components/SiteFooter.vue',
      'components/HeroSection.vue',
      'components/DownloadCta.vue',
      'components/FaqSection.vue',
      'nuxt.config.ts',
    ]
    for (const f of surfaces) {
      const src = read(f)
      expect(src, `${f} contém número antigo`).not.toContain('559892093812')
      expect(src, `${f} contém número antigo`).not.toContain('98 9209-3812')
    }
  })

  it('FAQ de suporte cita o número novo', () => {
    const suporte = site.faq.find((f) => f.question.includes('suporte'))
    expect(suporte?.answer).toContain('(13) 99787-0601')
  })
})

describe('AC-6 — SEO (RF-P6)', () => {
  it('title e description novos', () => {
    expect(site.seo.title).toBe('AGENVA — Agenda para beleza, estética e bem-estar')
    expect(site.seo.description).toContain('autônomos, MEIs, salões de beleza')
    expect(site.seo.description).toContain('bem-estar')
  })

  it('nuxt.config e useHead consumem o title/description central', () => {
    for (const f of ['nuxt.config.ts', 'app.vue', 'pages/index.vue']) {
      if (!existsSync(resolve(root, f))) continue
      const src = read(f)
      if (src.includes('title:')) {
        expect(src).toContain('site.seo')
      }
    }
  })
})

describe('AC-8 — regressão do fluxo de assinatura (RF-P10.11)', () => {
  it('nav e CTAs de assinatura intactos', () => {
    expect(site.nav.some((n) => n.href === '/assinatura')).toBe(true)
    expect(read('pages/assinatura.vue')).toContain('/v1/me')
  })
})
