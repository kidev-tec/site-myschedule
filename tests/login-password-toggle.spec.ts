/**
 * Login admin: botão de mostrar/esconder senha.
 * - input com :type dinâmico (password ↔ text) via showPassword
 * - botão type="button" (não submete o form), aria-label/aria-pressed
 * - CSS posiciona o botão dentro do campo (.pass-wrap)
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(resolve(root, "pages/admin/login.vue"), "utf8");

describe("login: mostrar/esconder senha", () => {
  it("estado showPassword controla o type do input", () => {
    expect(src).toContain(":type=\"showPassword ? 'text' : 'password'\"");
    expect(src).toContain("const showPassword = ref(false)");
  });

  it("botão é type=button (não submete) e acessível", () => {
    expect(src).toMatch(/type="button"[\s\S]{0,200}class="pass-toggle"/);
    expect(src).toContain(":aria-label=\"showPassword ? 'Esconder senha' : 'Mostrar senha'\"");
    expect(src).toContain(":aria-pressed=\"showPassword\"");
    expect(src).toContain("@click=\"showPassword = !showPassword\"");
  });

  it("CSS posiciona o toggle dentro do campo", () => {
    expect(src).toContain(".pass-wrap {");
    expect(src).toContain(".pass-toggle {");
    expect(src).toMatch(/\.pass-toggle[\s\S]{0,250}position: absolute/);
  });
});
