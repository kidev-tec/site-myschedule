/**
 * Unit — dados e lógica do carrossel de segmentos.
 * SPEC-site-posicionamento v1.0.0: a comunicação pública é fase 1 (beleza,
 * estética e bem-estar); a capacidade multi-segmento do app (presets do
 * onboarding no segment_preset.dart) permanece intacta — copy ≠ capability.
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { site } from '../data/site'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('site.segments (carrossel fase 1)', () => {
  it('contém exatamente os 5 públicos da fase comercial 1', () => {
    expect(site.segments.map((s) => s.title)).toEqual([
      'Autônomos e MEIs da beleza',
      'Salões de beleza',
      'Barbearias',
      'Estética',
      'Bem-estar',
    ])
  })

  it('cada segmento tem título, descrição e imagem não vazios', () => {
    for (const s of site.segments) {
      expect(s.title.length).toBeGreaterThan(3)
      expect(s.description.length).toBeGreaterThan(20)
      expect(s.image).toMatch(/^\/segments\/[a-z-]+\.webp$/)
    }
  })

  it('títulos únicos (keys estáveis do carrossel)', () => {
    const titles = site.segments.map((s) => s.title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('hero posiciona o app para beleza, estética e bem-estar', () => {
    expect(site.hero.eyebrow).toContain('BEM-ESTAR')
    expect(site.hero.subtitle).toContain('salões de beleza')
    expect(site.hero.subtitle).not.toContain('multi-segmento')
  })
})

describe('capability ↔ copy (regressão da paridade antiga)', () => {
  it('presets multi-segmento do app permanecem intactos no fixture', () => {
    const dart = readFileSync(resolve(root, 'tests/fixtures/segment_preset.dart'), 'utf8')
    // O app continua multi-segmento: presets preservados.
    for (const label of ['Barbearia', 'Odontologia', 'Veterinária', 'Mecânica']) {
      expect(dart, `preset removido do app: ${label}`).toContain(label)
    }
  })

  it('site público NÃO lista segmentos futuros (copy fase 1)', () => {
    const json = JSON.stringify(site.segments)
    for (const futuro of ['Veterinária', 'Odontologia', 'Mecânica', 'Banho e Tosa']) {
      expect(json, `segmento futuro vazou para o site: ${futuro}`).not.toContain(futuro)
    }
  })
})
