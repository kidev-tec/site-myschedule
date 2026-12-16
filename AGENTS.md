# AGENTS.md — site-myschedule (site AGENVA)

> Lido por Hermes, Claude Code, Codex, Cursor. Sem segredos.

## O que é
Site institucional + área do cliente do AGENVA. Nuxt (SSG/Vercel), Vue, Pinia, Vitest, Playwright, Stryker.

## Comandos (package.json)
```bash
pnpm install --frozen-lockfile
pnpm dev            # nuxt dev
pnpm lint           # eslint .
pnpm typecheck      # nuxt typecheck
pnpm generate       # SSG
pnpm test           # vitest run
pnpm exec playwright test   # E2E
```
Node >= 24.6, pnpm 12.21 (ver `engines`/`packageManager`).

## Convenções
- Fluxo: `feat/*` → PR base `staging` → `main`. Nunca push direto.
- Commits assinados (`-S`), Conventional Commits.
- Conteúdo legal/preços: alterar só com fonte (docs) — não inventar.
- Registrar mudanças em `CHANGELOG.md`.

## NÃO fazer
- Não commitar `.env*` (só `.env.example`), tokens ou chaves.
- Não baixar threshold de teste nem excluir arquivo da cobertura para passar CI.
- Não escolher LICENSE (decisão humana).
