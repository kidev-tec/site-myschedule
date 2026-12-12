/**
 * SPEC-retenção RF-R7/AC9 (site):
 * - EngagementBanner: visível logado pilot/pendente; ativo → ausente; link /assinatura
 * - /assinatura: checkbox de e-mails dispara PATCH /v1/me {retention_opt_in}
 * - copy: "Teste grátis por 7 dias" no hero e no pricing; "15 dias" = 0
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { engagementVisible, situation, type Subscription } from "../lib/account";
import { site } from "../data/site";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

const base: Subscription = {
  status: "active",
  plan: "monthly",
  paid_until: "2027-01-10T15:00:00.000Z",
  price_cents: 6499,
  regular_cents: 6499,
  promo_cycles: null,
  installments: null,
  overdue: false,
  grace_until: null,
  canceled: false,
  can_pay: false,
  can_cancel: true,
  payments: [],
};

describe("banner: quando aparecer", () => {
  it.each([
    [{ status: "pilot" }],
    [{ status: "incomplete" }],
    [{ status: "past_due", overdue: true }],
    [{ canceled: true }],
  ])("%o → visível", (patch) => {
    const sub = { ...base, ...patch } as Subscription;
    expect(engagementVisible(sub)).toBe(true);
    // o texto do banner é a situation() resumida
    expect(situation(sub)).toBeTruthy();
  });

  it("logado active → sem banner", () => {
    expect(engagementVisible(base)).toBe(false);
    expect(engagementVisible({ ...base, plan: "annual" })).toBe(false);
  });
});

describe("banner: componente e montagem", () => {
  const banner = read("components/account/EngagementBanner.vue");

  it("só renderiza quando engagementVisible e aponta /assinatura", () => {
    expect(banner).toContain("engagementVisible");
    expect(banner).toContain('to="/assinatura"');
    expect(banner).toContain("Minha assinatura");
  });

  it("consulta a assinatura só logado, falha silenciosa", () => {
    expect(banner).toContain("/v1/billing/subscription");
    expect(banner).toContain("ensureInit");
    expect(banner).toMatch(/catch[\s\S]{0,80}sub\.value = null/);
  });

  it("montado no topo do site público, fora do admin", () => {
    expect(read("components/SiteHeader.vue")).toContain("<AccountEngagementBanner");
    const adminLayout = read("layouts/admin.vue");
    expect(adminLayout).not.toContain("EngagementBanner");
  });

  it("sem emoji, SVG inline Lucide stroke 1.75", () => {
    expect(banner).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    expect(banner).toContain('stroke-width="1.75"');
  });
});

describe("checkbox de e-mails na /assinatura", () => {
  const page = read("pages/assinatura.vue");

  it("lê o estado em GET /me e salva via PATCH /me", () => {
    expect(page).toContain("'/v1/me'");
    expect(page).toMatch(/api\.patch\(\s*'\/v1\/me'/);
    expect(page).toContain("retention_opt_in");
    expect(page).toContain("Quero receber e-mails de novidades e lembretes");
  });

  it("erro humano discreto", () => {
    expect(page).toContain('role="alert"');
  });
});

describe("copy do trial (ADR-R9)", () => {
  it("hero e pricing dizem 7 dias; 15 dias não existe", () => {
    expect(site.hero.proof).toContain("Teste grátis por 7 dias");
    expect(site.pricing.trial).toBe("Teste grátis por 7 dias.");
    const raw = read("data/site.ts");
    expect(raw).not.toContain("15 dias");
    expect(read("components/PricingSection.vue")).toContain("site.pricing.trial");
  });
});

describe("contrato §5 nos tipos", () => {
  const account = read("lib/account.ts");
  it("Subscription traz subscription_url; Me traz retention_opt_in", () => {
    expect(account).toMatch(/subscription_url[?:]/);
    expect(account).toMatch(/retention_opt_in/);
  });
});
