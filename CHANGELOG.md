# Changelog

## [0.3.1] — 2026-12-01 (feat/termos-recebimento-online, PR #10)

### Termos e privacidade: recebimento online (Asaas)
- Termos de Uso §8 "Recebimento online (Asaas)": conta própria do profissional no Asaas (criada pelo Agenva ou conectada por chave de API nomeada "Agenva", desconectável a qualquer momento); o dinheiro cai direto na conta Asaas do profissional — o AGENVA não recebe nem movimenta os valores.
- Política de Privacidade: dados enviados ao Asaas só se o recebimento online for ativado (cadastro da conta e cobranças com nome/CPF do cliente); chave de API guardada criptografada.
- Somente conteúdo legal; `legal.lastUpdated` mantido em 01/12/2026.

## [0.3.0] — 2026-12-01 (feat/pricing-promo, PR #8)

### Fim do trial público + preço promocional de lançamento (ADR-S05, SPEC v1.0.0)
- Removida toda promessa pública de trial (15 dias): hero, pricing, FAQ, CTA final e termos §7 (dados permanecem em somente leitura ao cancelar).
- R$ 29,90/mês marcado como **preço promocional de lançamento, por tempo limitado** — sem data de expiração inventada (R3) e sem checkout no site (G-S2 mantido).
- Novo campo tipado `pricing.badge` (pill em `PricingSection.vue`) com tokens existentes, texto visível + aria-label, legível a 360px.
- JSON-LD `FAQPage` propagada com a nova copy; `MobileApplication.offers` {29.90, BRL} intacto; meta/OG sem trial.
- `legal.lastUpdated` → 01/12/2026 (data da PR; refazer bump + expects AC2 se merge ocorrer em outra data).
- Testes: gates G-T1..G-T6 em `static-output.spec.ts` (TDD RED→GREEN, commits 1458bc0 → 73c3c2d); 42 passed | 3 skipped + e2e 6/6.

## [0.2.0] — 2026-11-26 (feat/admin-embedded, PR #2)

### Admin embutido (SPEC-admin-v1.1.0)
- Painel admin migrado do standalone `agenva-admin` (Vite/Vue) para rota protegida `/admin/*` client-only (ssr:false) no site institucional.
- **Login** Firebase Auth (email/senha) em `/admin/login` com allowlist de UX (NUXT_PUBLIC_ADMIN_EMAILS); autoridade real de segurança = API admin-guard (401/403, users.role=platform_admin).
- **Páginas**: `/admin` (tenants + filtros), `/admin/tenants/[id]` (detalhe), `/admin/audit` (auditoria) — layout admin fullscreen (100svh), pré-render em shells sem dado sensível.
- **Middleware** `admin` (redirect login) + plugin `admin-auth` (init auth client).
- **Env**: `runtimeConfig.public` (NUXT_PUBLIC_FIREBASE_*, NUXT_PUBLIC_API_BASE_URL, NUXT_PUBLIC_ADMIN_EMAILS) — fix B1 do QA (import.meta.env não era inlinado no bundle).
- **noindex** em todas as rotas /admin (useHead no layout) + sitemap sem /admin.
- Dependências: firebase, pinia, @pinia/nuxt; vue-router pin 5.4.0 (bug 5.5.2 no prerender); pnpm-workspace.yaml allowBuilds.
- Testes: 34 (31 pass + 3 skip E2E condicionais), incl. AC1 (HTML pré-render sem Bearer/idToken), AC4 (noindex/sitemap).

### CI
- PR→main com `pnpm install --frozen-lockfile` (pnpm-lock.yaml versionado, sem package-lock).
- E2E Playwright com webServer `pnpm dev`.

> Admin standalone (rafaumeu/agenva-admin) fica DEPRECATED — decommission do deploy Vercel só com aprovação explícita.
