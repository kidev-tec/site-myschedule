/**
 * ADDENDUM-seguranca-headers-https-v1 D1 / AC-H2 — headers de segurança via
 * routeRules do nuxt.config.ts (fonte única: lib/security-headers.ts).
 */
import { existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { securityHeaders } from '../lib/security-headers'

// nuxt.config chama defineNuxtConfig (global do Nuxt) — identidade basta no vitest
;(globalThis as Record<string, unknown>).defineNuxtConfig = (c: unknown) => c
const config = (await import('../nuxt.config')).default

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('security headers (Hostinger/Nitro)', () => {
  it('5 headers exatos; CSP só Report-Only', () => {
    expect(securityHeaders).toEqual({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Strict-Transport-Security': 'max-age=15552000',
      'Content-Security-Policy-Report-Only':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; report-uri /csp-report",
    })
    expect(Object.keys(securityHeaders)).not.toContain('Content-Security-Policy')
  })

  it("routeRules '/**' aplica os headers; AASA mantém application/json", () => {
    const rr = (config as { routeRules?: Record<string, { headers?: Record<string, string> }> }).routeRules
    expect(rr?.['/**']?.headers).toEqual(securityHeaders)
    expect(rr?.['/.well-known/apple-app-site-association']?.headers?.['content-type']).toBe('application/json')
  })

  it('vercel.json removido (letra morta na Hostinger)', () => {
    expect(existsSync(resolve(root, 'vercel.json'))).toBe(false)
  })
})
