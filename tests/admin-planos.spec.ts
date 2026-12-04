import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  fromLocalInput,
  money,
  moneyInput,
  parseHundredths,
  promotionBody,
  promotionForm,
  settingsBody,
  toLocalInput,
} from "../lib/billing";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("valores digitados", () => {
  it.each([
    ["64,99", 6499],
    ["64.99", 6499],
    ["R$ 1.234,50", 123450],
    ["1.234", 123400],
    ["1234", 123400],
    ["12,5%", 1250],
    ["0", 0],
    ["", null],
    ["abc", Number.NaN],
    ["1,234", Number.NaN],
    ["-5", Number.NaN],
  ])("%s", (text, cents) => {
    expect(parseHundredths(text)).toEqual(cents);
  });

  it("vai e volta sem perder centavos", () => {
    for (const c of [2990, 6499, 64990, 123456]) {
      expect(parseHundredths(moneyInput(c))).toBe(c);
    }
    expect(moneyInput(null)).toBe("");
    expect(money(6499).replace(/\s/g, " ")).toBe("R$ 64,99");
  });

  it("data vai e volta no mesmo horário", () => {
    const iso = "2026-12-24T15:30:00.000Z";
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
    expect(toLocalInput(null)).toBe("");
    expect(fromLocalInput("")).toBeNull();
  });
});

describe("promoção", () => {
  const same = {
    name: "Natal",
    message: "Oferta",
    monthly_cents: 2990,
    annual_cents: null,
    monthly_cycles: 3,
    starts_at: "2026-12-01T12:00:00.000Z",
    ends_at: null,
    enabled: true,
  };
  const promo = { ...same, id: "p1", status: "active" as const };

  it("editar sem mexer manda os mesmos dados", () => {
    expect(promotionBody(promotionForm(promo))).toEqual({ body: same });
  });

  it("nova começa desligada; preço ruim ou sem início não passa", () => {
    const f = promotionForm();
    expect(f).toMatchObject({ id: null, enabled: false, cycles: "" });
    expect(promotionBody({ ...f, monthly: "x" }).error).toMatch(/29,90/);
    expect(promotionBody({ ...f, annual: "x" }).error).toMatch(/29,90/);
    expect(promotionBody({ ...f, startsAt: "" }).error).toMatch(/começa/);
  });
});

describe("preços padrão", () => {
  it("parcela vazia não é oferecida; 0 é sem juros", () => {
    expect(
      settingsBody({
        monthly: "64,99",
        annual: "649,90",
        rates: { "2": "", "3": "0", "12": "12,5" },
      }),
    ).toEqual({
      body: {
        monthly_cents: 6499,
        annual_cents: 64990,
        installment_rates: { "3": 0, "12": 1250 },
      },
    });
  });

  it("não manda preço vazio, inválido ou juros inválidos", () => {
    const ok = { monthly: "64,99", annual: "649,90", rates: {} };
    expect(settingsBody({ ...ok, monthly: "" }).error).toBeTruthy();
    expect(settingsBody({ ...ok, annual: "x" }).error).toBeTruthy();
    expect(settingsBody({ ...ok, rates: { "12": "x" } }).error).toMatch(/12x/);
  });
});

describe("página", () => {
  it("confirma na própria página (há navegador que bloqueia a do sistema)", () => {
    const src = read("pages/admin/planos.vue");
    expect(src).not.toMatch(/window\.confirm|[^a-zA-Z]confirm\(/);
    expect(src).toContain('role="dialog"');
  });

  it("protegida pelo login do painel e no menu", () => {
    const src = read("pages/admin/planos.vue");
    expect(src).toContain('middleware: "admin"');
    expect(src).toContain('layout: "admin"');
    expect(read("components/admin/AdminNav.vue")).toContain("/admin/planos");
  });
});
