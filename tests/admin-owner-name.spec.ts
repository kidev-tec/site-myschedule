/**
 * SPEC t_33b20419: admin exibe owner_name (nome real do owner).
 * Gate fonte: tipos estendidos + list/detail renderizam owner_name (API PR #91).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("admin owner name (front)", () => {
  it("tipos: TenantListItem inclui owner_name nullable", () => {
    const src = read("lib/types-admin.ts");
    expect(src).toContain("owner_name: string | null");
  });

  it("lista /admin/tenants: coluna Owner renderiza owner_name com fallback", () => {
    // SPEC-metrics ADR-M7: a lista mudou de /admin para /admin/tenants
    const src = read("pages/admin/tenants/index.vue");
    expect(src).toMatch(/owner_name/);
    expect(src).toMatch(/t\.owner_name/);
  });

  it("detalhe /admin/tenants/:id: Owner mostra nome real com fallback", () => {
    const src = read("pages/admin/tenants/[id].vue");
    expect(src).toMatch(/detail\.owner_name/);
  });
});
