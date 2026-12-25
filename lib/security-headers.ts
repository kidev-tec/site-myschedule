/** ADDENDUM-seguranca-headers-https-v1 D1 — fonte única dos headers (nuxt.config + teste). */
export const securityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=15552000',
  // Report-Only: Nuxt usa inline styles; sem endpoint /csp-report (SSG) — dívida registrada no adendo
  'Content-Security-Policy-Report-Only':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; report-uri /csp-report",
}
