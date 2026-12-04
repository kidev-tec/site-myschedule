import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlans, planCards } from "../lib/plans";
import type { CurrentPlans } from "../lib/types-admin";

const plain = (s: string | null) => s?.replace(/\s/g, " ") ?? null;
const base: CurrentPlans = {
  monthly: { price_cents: 6499, regular_cents: 6499 },
  annual: {
    price_cents: 64990,
    regular_cents: 64990,
    savings_cents: 12998,
    installments: [],
  },
  promotion: null,
};

afterEach(() => vi.unstubAllGlobals());

describe("planos no site", () => {
  it("preço padrão, sem riscado", () => {
    const [m, a] = planCards(base);
    expect(plain(m!.price)).toBe("R$ 64,99");
    expect(m!.regular).toBeNull();
    expect(plain(a!.price)).toBe("R$ 649,90");
    expect(a!.notes.map(plain)).toContain("Economize R$ 129,98 por ano.");
  });

  it("promoção por meses e parcelas", () => {
    const [m, a] = planCards({
      ...base,
      monthly: { price_cents: 2990, regular_cents: 6499 },
      annual: {
        ...base.annual,
        savings_cents: 0,
        installments: [
          { count: 12, installment_cents: 6093, total_cents: 73116 },
        ],
      },
      promotion: {
        name: "x",
        message: "y",
        monthly: true,
        annual: false,
        monthly_cycles: 3,
        ends_at: null,
      },
    });
    expect(plain(m!.regular)).toBe("R$ 64,99");
    expect(plain(m!.notes[0]!)).toBe("Por 3 meses; depois, R$ 64,99/mês.");
    expect(plain(a!.notes[0]!)).toBe(
      "Ou 12x de R$ 60,93 no cartão (total R$ 731,16).",
    );
  });

  it.each([
    ["API antiga", () => new Response("{}", { status: 401 })],
    ["resposta estranha", () => new Response("{}")],
    ["não é JSON", () => new Response("<html>")],
    ["fora do ar", () => { throw new Error("x"); }],
  ])("%s → sem preço, sem erro", async (_l, reply) => {
    vi.stubGlobal("fetch", vi.fn(async () => reply()));
    expect(await fetchPlans("https://api")).toBeNull();
  });

  it("lê do endereço público", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(base)));
    vi.stubGlobal("fetch", f);
    expect(await fetchPlans("https://api")).toEqual(base);
    expect(f).toHaveBeenCalledWith("https://api/v1/plans", expect.anything());
  });
});
