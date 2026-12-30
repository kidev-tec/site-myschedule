# Changelog

## [0.8.4] — 2026-12-30

### Dependências
- Vue 3.5.48 (#74), Pinia 4.1.1 (#75) e Nuxt 4.7.1 (#78).
- **vue-router 5.4.0 → 5.7.7** (#77): sai o pin da 0.2.0 (bug da 5.5.2 no prerender); as 10 páginas geradas com as duas versões têm o mesmo texto e os mesmos links.

### CI e governança
- Actions do CI: `pnpm/action-setup` v6 (#70), `actions/checkout` v7 (#71) e `actions/setup-node` v7 (#72).
- Dependabot abre PRs contra a `staging` (#79) e ignora o TypeScript 7 enquanto o `typescript-eslint` não o suporta (#81).

## [0.8.3] — 2026-12-30

### Área do cliente
- **Link de ajuda no banner**: "Precisa de ajuda? Fale com a gente" leva a `/conta/chamados`; só aparece quando o banner está visível — #67.

### Segurança
- **Headers de segurança** aplicados em todas as rotas via `routeRules` do Nuxt (fonte única em `lib/security-headers.ts`); CSP apenas em modo Report-Only — #67.
- `vercel.json` removido: o deploy é na Hostinger e o arquivo não tinha efeito — #67.

### Governança
- CODEOWNERS, Dependabot, gitleaks, `.editorconfig` e `AGENTS.md` — #66.

## [0.8.2] — 2026-12-15

### Home: animação no banner
- **"A agenda que conecta"**: animação suave no fundo do hero — grade de pontos discreta (a agenda), clientes e profissionais flutuando devagar; a cada 2–3s um cliente se conecta a um profissional por uma curva com luz e um horário da grade é reservado (✓) — #62.
- Baixa opacidade e centro mascarado para não competir com título e botões; máx. 3 conexões simultâneas e menos pontos no mobile.
- Pausa fora da tela e com a aba oculta; quadro estático com `prefers-reduced-motion`; canvas `aria-hidden` montado só no cliente (`<ClientOnly>`).

## [0.8.1] — 2026-12-15

### Home: segmentos e rodapé
- **Fotos reais nos 5 cards** de "Para quem é o AGENVA?" (manicure, cabeleireira, barbeiro, limpeza de pele e massagem), no lugar das ilustrações; fotos Pexels de licença livre, WebP 1200px com 20–45 KB cada.
- **Carrossel novo**: slides deslizam; bolinhas dão lugar a setas laterais; arrastar com o dedo (ou mouse) troca o slide; autoplay pausa no hover e respeita `prefers-reduced-motion` — #58.
- **Rodapé**: e-mail de contato na linha de baixo do WhatsApp.
- E2E do carrossel atualizado: 5 slides, setas com loop e arrastar.

## [0.8.0] — 2026-12-14

### Chamados
- **Meus chamados** (`/conta/chamados`): o assinante vê os próprios chamados e acompanha as respostas; chamado resolvido pode ser reaberto, com aviso explicativo.
- **Painel /admin/chamados**: paridade com o MVP2 (FE-01..FE-04).

### Painel: dashboard de KPIs de negócio (/admin)
- **/admin** vira o dashboard: MRR, MRR em risco/inadimplência, churn 30d, ativos vs trial/piloto/incompletos, LTV estimado, funil (30d/acumulado), coortes de retenção, uso por tenant com risco de churn, KPIs de chamados, rankings de planos e super users.
- **CSV por bloco** em Excel pt-BR (BOM UTF-8, `;`, decimal vírgula); células iniciadas em `= + - @` neutralizadas contra injeção.
- Lista de estabelecimentos muda para **/admin/tenants**; menu: "Visão geral" + "Estabelecimentos".
- Consome `GET /v1/admin/metrics` da API (PR kidev-tec/api-myschedule#109, publicado na API v2.4.0).
- SPEC-metrics-dashboard v1.0.0 FROZEN; revisão independente + re-review aprovadas; 150 testes, typecheck e lint 0, CI verde.

## [0.7.1] — 2026-12-08

### Páginas legais — migração do WhatsApp (pendência R1 do PR #49)
- **Número novo nas páginas legais**: (13) 99787-0601 nas 6 ocorrências de privacidade/termos (canal do DPO, suporte e dúvidas) — fecha o risco LGPD art. 41 de canal publicado inoperante.
- **E-mail de dúvidas**: atendimento@agenva.app.br como canal alternativo na política de privacidade.
- **Vigência atualizada**: 08/12/2026 nos dois documentos legais (gates de data seguem junto).
- **Gates reforçados**: RF-S4 (static-output) ancora o número novo; superfícies das páginas legais entram no teste anti-número-antigo (positioning AC-3/AC-5).

## [0.7.0] — 2026-12-08

### Reposicionamento comercial — fase 1 (beleza, estética e bem-estar)
- **Hero novo**: o site apresenta o AGENVA para quem trabalha com beleza, estética e bem-estar (SPEC-site-posicionamento v1.0.0).
- **Carrossel de públicos**: 5 cards — autônomos e MEIs da beleza, salões de beleza, barbearias, estética e bem-estar.
- **WhatsApp unificado**: (13) 99787-0601 em todas as superfícies (hero, rodapé e JSON-LD); o número antigo saiu do site.
- **E-mail de atendimento**: atendimento@agenva.app.br no rodapé.
- **SEO renovado**: metas e dados estruturados alinhados ao novo posicionamento.

## [0.6.3] — 2026-12-07

### Retenção (resgate de assinantes)
- **Banner de assinatura inativa**: para contas com assinatura cancelada, banner discreto oferecendo reativação; oculto quando a consulta falha (fail-safe público) e não aparece para quem está deslogado.
- **Página "Minha assinatura"**: checkbox de opt-in de e-mails de retenção, gravado via PATCH e revertido com aviso se o salvamento falhar.
- Não se consulta assinatura em `/assinatura` (evita banner redundante).

## [0.6.2] — 2026-12-04

### Botão Voltar nas páginas legais
- `/privacidade` e `/termos`: botão "← Voltar" só para quem chegou clicando no próprio site. Quem abre o endereço direto (como o app) não vê o botão.

## [0.6.1] — 2026-12-04

### Privacidade e termos abertos pelo app
- `/privacidade` e `/termos` sem menu nem rodapé com links: só a marca. O app abre essas páginas, e por elas não se chega aos planos nem à assinatura (regras da Apple e do Google).
- Termos §7: tirada a menção a pagar "no app" e a "Minha assinatura".

## [0.6.0] — 2026-12-04

### Assinatura feita no site (app nas lojas sem compra)
- **Minha assinatura** (`/assinatura`): entrar ou criar a conta (e-mail e senha ou Google), escolher mensal ou anual com parcelas, pagar, pagar mensalidade atrasada, cancelar e ver os pagamentos.
- Link de promoção (`/promo/CODIGO`) pago no próprio site; o iPhone não abre mais o app nesse endereço.
- Página inicial: botão "Assinar agora" na seção de preços e menu "Minha assinatura".
- Painel: **Assinantes** lista quem pagou pelo modelo novo (plano, situação, preço, validade, id no Asaas).
- Painel: textos de preços e links falam do site, não do app.

## [0.5.0] — 2026-12-04

### Planos, promoções e links
- Painel: **Planos e preços** (preços padrão, promoções, juros do parcelamento, vencimentos e histórico).
- Painel: **Links de promoção** com plano, preço, parcelas, limite, e-mails e ligar/desligar.
- Painel: chamados e nome do dono do estabelecimento.
- Site: preços lidos do painel (`GET /v1/plans`); nenhum valor fixo no HTML.
- Site: página `/promo/CODIGO` e arquivos `.well-known` para o link abrir o app.
- Termos de Uso §7: planos mensal e anual, atraso e cancelamento (04/12/2026).

## [0.4.1] — 2026-12-03

### Correções e refinamentos do painel administrativo
- Refresh aguarda a restauração da sessão antes de redirecionar.
- Login preserva layout, noindex e identidade visual; controles aguardam hidratação e toggle de senha acessível usa SVG.
- Menu, paginação e navegação usam ícones SVG e logo AGENVA.
- Regressão validada com 61 testes unitários e 7 E2E.
- Manifesto alinhado à versão do changelog; primeira tag desta sequência: v0.4.1.

## [0.4.0] — 2026-12-02 (feat/admin-wiring, PR #11)

### Admin wiring: env Firebase + ícones checkline + noindex/robots (SPEC-admin-wiring v1.0.0)
- `.env.example` (novo): documenta `NUXT_PUBLIC_FIREBASE_{API_KEY,AUTH_DOMAIN,PROJECT_ID}` (chaves de cliente — não segredos; só as 3 exigidas por `isFirebaseConfigured()`), `NUXT_PUBLIC_API_BASE_URL` e `NUXT_PUBLIC_ADMIN_EMAILS`. Valores reais ficam no ambiente do build de deploy (baked no SSG), nunca no repo (RF-W6/ADR-W1: reusar `minha-agenda-6665a`).
- Login: checkline com SVG inline (path Feather check, padrão `FeaturesSection.vue`) no lugar do CSS `li::before` — zero dependências (ADR-W2).
- `robots.txt`: + `Disallow: /admin/` (3ª camada de noindex — ADR-W3; meta e sitemap já cobriam).
- `stores/auth.ts`: `auth/unauthorized-domain` → "Domínio não autorizado para login. Adicione agenva.app.br aos domínios autorizados no Firebase Console." — antes caía em "Falha de conexão" enganosa (RF-W5).
- Gates G-W1 (robots pós-generate), G-W2 (noindex ×3 shells) e G-W3 (erro de domínio) em `tests/admin-embedded.spec.ts` + `tests/admin-login-errors.spec.ts` — TDD (b63f34c → 5099d4a; fix de path do gate em 2b1abd6).
- Testes: 48 passed | 0 skipped + e2e 6/6.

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
