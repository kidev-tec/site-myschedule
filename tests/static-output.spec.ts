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

describe('AC2 — páginas LGPD (SPEC-seguranca-lgpd v1.0.0)', () => {
  it('footer da home linka /privacidade e /termos', () => {
    const html = readOut('index.html')
    expect(html).toContain('href="/privacidade"')
    expect(html).toContain('href="/termos"')
  })

  it('privacidade: 12 seções (h2) + TOC com as mesmas âncoras', () => {
    const html = readOut('privacidade/index.html')
    const h2 = (html.match(/<h2 id="/g) ?? []).length
    const toc = (html.match(/href="#[a-z0-9-]+"/g) ?? []).length
    expect(h2).toBe(12)
    expect(toc).toBe(12)
  })

  it('privacidade: conteúdo RF-S4 (DPO, ANPD, Marco Civil, art.48, transferência)', () => {
    const html = readOut('privacidade/index.html')
    expect(html).toContain('09/12/2026')
    expect(html).toContain('LGPD (Lei 13.709/2018)')
    // DPO nomeado (art. 41 §2º)
    expect(html).toContain('Rafael Zendron, Encarregado de Proteção de Dados')
    // ANPD art. 18-B
    expect(html).toContain('https://www.gov.br/anpd')
    // Marco Civil art. 15 — logs ≥ 6 meses
    expect(html).toContain('seis meses')
    expect(html).toContain('Lei 12.965/2014')
    // Incidentes art. 48 — prazo razoável (LEG-01: sem promessa de 72h ANPD)
    expect(html).toContain('prazo razoável')
    // Transferência internacional arts. 33-36 — tabela por prestador
    expect(html).toContain('transferência internacional')
    for (const p of ['Firebase/Google', 'Supabase', 'Hostinger', 'Resend', 'Asaas']) {
      expect(html).toContain(p)
    }
    expect(html).toContain('<table>')
    expect(html).toContain('13) 99787-0601')
    expect(html).toContain('atendimento@agenva.app.br')
    // Direitos art. 18 completos
    expect(html).toContain('Anonimização')
    expect(html).toContain('formato JSON')
    expect(html).toContain('Oposição')
    expect(html).toContain('Revogação')
  })

  it('privacidade: LEG-01 — provedor/DPO/prazos factuais', () => {
    const html = readOut('privacidade/index.html')
    expect(html).not.toContain('Google Cloud (Supabase)')
    // eliminação imediata na exclusão de conta (não "em até 30 dias")
    expect(html).not.toContain('em até 30 dias')
    // mapa de dados sem CPF (coluna dropada — RF-S1)
    expect(html).not.toContain('CPF (opcional)')
    expect(html).not.toMatch(/campo CPF|CPF do seu cliente/)
    // LEG-01: hosting real do site = Hostinger/hcdn (D10a) — Vercel fora
    expect(html).not.toContain('Vercel')
    // LEG-01: número morto jamais publicado
    expect(html).not.toContain('98 9209-3812')
    // LEG-01: backups conforme execução real (2×/dia, 30 dias)
    expect(html).toContain('duas vezes ao dia')
    expect(html).toContain('retenção de 30 dias')
  })

  it('termos: 12 seções (h2) + TOC com as mesmas âncoras', () => {
    const html = readOut('termos/index.html')
    const h2 = (html.match(/<h2 id="/g) ?? []).length
    const toc = (html.match(/href="#[a-z0-9-]+"/g) ?? []).length
    expect(h2).toBe(12)
    expect(toc).toBe(12)
  })

  it('termos: conteúdo RF-S5 (exclusão, CDC art.51, vulnerabilidades, §7 sem trial)', () => {
    const html = readOut('termos/index.html')
    expect(html).toContain('Termos de Uso')
    expect(html).toContain('09/12/2026')
    expect(html).toContain('pessoal e intransferível')
    expect(html).toContain('99% de disponibilidade')
    // Seção Exclusão de Conta — quinze dias úteis (G-T1 proíbe "15 dias" literal)
    expect(html).toContain('Exclusão de conta')
    expect(html).toContain('quinze dias úteis')
    expect(html).toContain('EXCLUIR')
    // Caveat CDC art. 51
    expect(html).toContain('Código de Defesa do Consumidor')
    // Reporte de vulnerabilidades — SLA 72h
    expect(html).toContain('vulnerabilidades')
    expect(html).toContain('72 horas')
    // §7: preço + modo leitura (SPEC-pricing — sem trial)
    expect(html).toContain('R$ 29,90/mês')
    expect(html).toContain('modo leitura')
    // LEG-01: número morto jamais publicado (e-mail do DPO apontado sem URL — gate 62b7c2b no .md)
    expect(html).not.toContain('98 9209-3812')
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
    expect(desc).toContain('salões de beleza')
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

describe('RF-S9-site — security headers (vercel.json)', () => {
  it('vercel.json existe e aplica os 5 headers em todas as rotas', () => {
    const cfg = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8'))
    const all = cfg.headers.find((h: { source: string }) => h.source === '/(.*)')
    expect(all).toBeDefined()
    const headers: Record<string, string> = {}
    for (const h of all.headers) headers[h.key] = h.value
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['Strict-Transport-Security']).toBe('max-age=15552000')
    // CSP Report-Only (Nuxt usa inline styles — não enforce)
    expect(headers['Content-Security-Policy-Report-Only']).toBe(
      "default-src 'self'; style-src 'self' 'unsafe-inline'; report-uri /csp-report",
    )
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
