/**
 * SPEC-admin-mvp2 (front): páginas novas + nav com logout.
 * - 3 páginas admin novas existem, com middleware admin e chamadas às rotas novas
 * - AdminNav presente no layout, com botão Sair
 * - tipos admin estendidos
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("admin-mvp2 front", () => {
  it("páginas novas existem com middleware admin + rota da API certa", () => {
    const pages = [
      ["pages/admin/users.vue", "/v1/admin/users"],
      ["pages/admin/subscribers.vue", "/v1/admin/subscribers"],
      ["pages/admin/profissionais.vue", "/v1/admin/professional-links"],
    ] as const;
    for (const [f, route] of pages) {
      expect(existsSync(resolve(root, f)), f).toBe(true);
      const src = read(f);
      expect(src).toContain('middleware: "admin"');
      expect(src).toContain(route);
    }
  });

  it("AdminNav tem menu com as 5 seções e botão Sair", () => {
    const src = read("components/admin/AdminNav.vue");
    for (const label of [
      "Estabelecimentos",
      "Usuários",
      "Assinantes",
      "Profissionais",
      "Auditoria",
    ]) {
      expect(src).toContain(label);
    }
    expect(src).toMatch(/@click="sair"/);
    expect(src).toMatch(/auth\.logout\(\)/);
    expect(src).toContain('navigateTo("/admin/login")');
    // nav some no login
    expect(src).toContain('route.path !== "/admin/login"');
  });

  it("layout admin inclui AdminNav", () => {
    expect(read("layouts/admin.vue")).toContain("<AdminNav />");
  });

  it("tipos admin estendidos (RF-01/02/04)", () => {
    const src = read("lib/types-admin.ts");
    expect(src).toContain("UsersPage");
    expect(src).toContain("SubscribersPage");
    expect(src).toContain("ProfessionalLinksPage");
  });
});
