/**
 * Verificação automatizada do output estático (PLAN passo 7).
 * Rodar DEPOIS de `pnpm generate`.
 *
 * AC1 — 3 rotas pré-renderizadas; sem `server/` no repo.
 * AC2 — links legais no footer + títulos/texto migrado nos HTMLs.
 * AC4 — robots.txt, sitemap.xml, favicon, OG 1200×630 + meta tags na home.
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(root, '.output/public')

const readOut = (p: string) => readFileSync(resolve(out, p), 'utf8')

/** PNG IHDR: bytes 16..20 = width, 20..24 = height (big-endian). */
const pngSize = (p: string) => {
  const b = readFileSync(resolve(out, p))
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

const hasDir = (p: string) => {
  const full = resolve(root, p)
  return existsSync(full) && statSync(full).isDirectory()
}

describe('AC1 — SSG puro', () => {
  it('.output/public existe (rodar `pnpm generate` antes dos testes)', () => {
    expect(existsSync(out), '.output/public ausente — rode pnpm generate').toBe(true)
  })

  it('pré-renderiza /, /privacidade, /termos', () => {
    for (const f of ['index.html', 'privacidade/index.html', 'termos/index.html']) {
      expect(existsSync(resolve(out, f)), `faltou ${f}`).toBe(true)
    }
  })

  it('repo NÃO contém pasta server/ (RF-S1)', () => {
    const forbidden = ['server', 'server/api', 'server/routes', 'api']
    for (const d of forbidden) {
      expect(hasDir(d), `pasta proibida presente: ${d}`).toBe(false)
    }
  })

  it('seções da home renderizam no HTML gerado', () => {
    const html = readOut('index.html')
    for (const id of ['como-funciona', 'funcionalidades', 'precos', 'faq', 'baixar']) {
      expect(html).toContain(`id="${id}"`)
    }
  })
})

describe('AC2 — páginas LGPD', () => {
  it('footer da home linka /privacidade e /termos', () => {
    const html = readOut('index.html')
    expect(html).toContain('href="/privacidade"')
    expect(html).toContain('href="/termos"')
  })

  it('privacidade contém título, data e texto LGPD migrado literalmente', () => {
    const html = readOut('privacidade/index.html')
    expect(html).toContain('Política de Privacidade')
    expect(html).toContain('01/12/2026')
    expect(html).toContain('LGPD (Lei 13.709/2018)')
    // R3: reuso literal — a inconsistência "Google Cloud (Supabase)" é intencional
    expect(html).toContain('Google Cloud (Supabase)')
    expect(html).toContain('55) 98 9209-3812')
  })

  it('termos contém título, data e seções migradas', () => {
    const html = readOut('termos/index.html')
    expect(html).toContain('Termos de Uso')
    expect(html).toContain('04/12/2026')
    expect(html).toContain('pessoal e intransferível')
    expect(html).toContain('99% de disponibilidade')
  })
})

describe('AC4 — SEO estático', () => {
  it('robots.txt e sitemap.xml no output', () => {
    expect(existsSync(resolve(out, 'robots.txt'))).toBe(true)
    const sm = readOut('sitemap.xml')
    expect(sm).toContain('<urlset')
    expect(sm).toContain('/privacidade')
    expect(sm).toContain('/termos')
  })

  it('favicon e OG image presentes; OG é 1200×630', () => {
    expect(existsSync(resolve(out, 'favicon.svg'))).toBe(true)
    expect(existsSync(resolve(out, 'og-image.png'))).toBe(true)
    expect(pngSize('og-image.png')).toEqual({ width: 1200, height: 630 })
  })

  it('home contém title, description, canonical, OG e twitter card', () => {
    const html = readOut('index.html')
    expect(html).toContain('<title>')
    expect(html).toContain('name="description"')
    expect(html).toContain('rel="canonical"')
    for (const tag of [
      'property="og:title"',
      'property="og:description"',
      'property="og:image"',
      'name="twitter:card"',
    ]) {
      expect(html, `faltou ${tag}`).toContain(tag)
    }
  })
})

describe('Gates ADR-S05 + ADR-R9 — trial público de 7 dias (SPEC-retenção v1.0.0)', () => {
  const pages = ['index.html', 'termos/index.html', 'privacidade/index.html']

  it('G-T1 trial público é só o de 7 dias; 15 dias não existe (ADR-R9)', () => {
    for (const p of pages) {
      const html = readOut(p)
      expect(html.match(/15 dias|per[íi]odo de teste de \d+/i), `trial antigo em ${p}`).toBeNull()
    }
    const home = readOut('index.html')
    // hero + pricing: fonte é TRIAL_DAYS=7 da API
    expect(home.match(/Teste gr[áa]tis por 7 dias/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('G-T2 preço nunca fica fixo no HTML (vem do painel)', () => {
    const html = readOut('index.html')
    expect(html).not.toContain('29,90')
    expect(html).not.toContain('"price":')
    expect(html).toContain('Planos mensal e anual')
  })

  it('G-T3 nunca vitalício nem urgência inventada (R3/R4)', () => {
    const html = readOut('index.html')
    expect(html.match(/vital[íi]cio|para sempre|definitivo|garantido|[úu]ltimas vagas|v[áa]lido at[ée]/i)).toBeNull()
  })

  it('G-T4 G-S2 mantido: sem desconto / a partir de / checkout', () => {
    const html = readOut('index.html')
    expect(html.match(/a partir de|desconto|checkout/i)).toBeNull()
  })

  it('G-T5 JSON-LD: FAQPage sem trial; MobileApplication sem preço fixo', () => {
    const html = readOut('index.html')
    const start = html.indexOf('"@type":"FAQPage"')
    const faqLd = start === -1 ? '' : html.slice(start, html.indexOf('</script>', start))
    expect(faqLd.match(/15 dias|teste gr[áa]tis|per[íi]odo de teste|trial/i)).toBeNull()
    expect(html).toContain('"@type":"MobileApplication"')
  })

  it('G-T6 meta/OG textuais intactos e sem trial (RF-T7, R1)', () => {
    const html = readOut('index.html')
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''
    const ogDesc = html.match(/<meta property="og:description" content="([^"]*)"/)?.[1] ?? ''
    expect(desc).toContain('Gerencie sua agenda de atendimentos')
    expect(ogDesc).toBe(desc)
    for (const t of [desc, ogDesc]) {
      expect(t.match(/15 dias|teste gr[áa]tis|gr[áa]tis|per[íi]odo de teste|trial/i)).toBeNull()
    }
  })

  it('G-T2b CTA final sem trial: "Quero começar agora"', () => {
    const html = readOut('index.html')
    expect(html).toContain('Quero começar agora')
    expect(html).not.toContain('Quero participar do teste')
  })

  it('G-T5b termos §7 sem trial: assinatura exigida desde o início', () => {
    const html = readOut('termos/index.html')
    expect(html).toContain('assinatura ativa desde o início')
    expect(html).toContain('somente leitura')
  })
})

describe('Conteúdo comercial (gates)', () => {
  it('G-S2 mantido: sem checkout no site', () => {
    expect(readOut('index.html').match(/a partir de|desconto|checkout/i)).toBeNull()
  })

  it('G-S1 pendente: sem URL TestFlight (CTA cai no WhatsApp/âncora)', () => {
    const html = readOut('index.html')
    expect(html).not.toContain('testflight')
  })

  it('Play Store apenas como "Em breve" — sem URL falsa', () => {
    const html = readOut('index.html')
    expect(html).toContain('Em breve no Google Play')
    expect(html).not.toContain('play.google.com')
  })
})
