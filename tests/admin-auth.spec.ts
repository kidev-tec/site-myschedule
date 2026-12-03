/**
 * TDD F4 — allowlist de UX (normalização lowercase, trim, separada por vírgula).
 * A autoridade continua na API; aqui é só evitar tentativa de login na UI.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { adminAllowlist, isAllowedEmail } from "~/lib/allowlist";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("allowlist de UX (NUXT_PUBLIC_ADMIN_EMAILS)", () => {
  it("lista é de strings normalizadas (lowercase, sem vazios)", () => {
    for (const e of adminAllowlist()) {
      expect(e).toBe(e.trim().toLowerCase());
      expect(e.length).toBeGreaterThan(0);
    }
  });

  it("aceita email com maiúsculas/espaços (normalizado)", () => {
    // env de teste define NUXT_PUBLIC_ADMIN_EMAILS com admin@teste.com
    expect(isAllowedEmail("  ADMIN@Teste.COM ")).toBe(
      isAllowedEmail("admin@teste.com"),
    );
  });

  it("recusa email fora da lista", () => {
    expect(isAllowedEmail("intruso@evil.com")).toBe(false);
  });
});

describe("reidratação da sessão no refresh (middleware espera init)", () => {
  it("middleware admin é async e espera ensureInit antes de decidir", () => {
    const src = readFileSync(resolve(root, "middleware/admin.ts"), "utf8");
    expect(src).toMatch(/async \(to\)/);
    expect(src).toContain("await auth.ensureInit()");
  });

  it("store expõe ensureInit idempotente (promise compartilhada)", () => {
    const src = readFileSync(resolve(root, "stores/auth.ts"), "utf8");
    expect(src).toContain("ensureInit(): Promise<void>");
    expect(src).toContain("if (!initPromise) initPromise = this.init()");
  });

  it("plugin usa ensureInit (não init direto)", () => {
    const src = readFileSync(resolve(root, "plugins/admin-auth.ts"), "utf8");
    expect(src).toContain("auth.ensureInit()");
  });
});
