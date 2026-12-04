/** Preços públicos (GET /v1/plans) — os mesmos que o app mostra e cobra. */
import { money } from "./billing";
import type { CurrentPlans } from "./types-admin";

export type PlanCard = {
  name: string;
  price: string;
  period: string;
  /** preço normal, riscado; null = sem promoção neste plano */
  regular: string | null;
  notes: string[];
};

export function planCards(p: CurrentPlans): PlanCard[] {
  const promo = p.promotion;
  const regular = (x: { price_cents: number; regular_cents: number }) =>
    x.price_cents < x.regular_cents ? money(x.regular_cents) : null;
  const last = p.annual.installments.at(-1);
  return [
    {
      name: "Plano mensal",
      price: money(p.monthly.price_cents),
      period: "/mês",
      regular: regular(p.monthly),
      notes: [
        ...(promo?.monthly_cycles
          ? [
              `Por ${promo.monthly_cycles} ${promo.monthly_cycles === 1 ? "mês" : "meses"}; depois, ${money(p.monthly.regular_cents)}/mês.`,
            ]
          : []),
        "Renova todo mês. Cancele quando quiser.",
      ],
    },
    {
      name: "Plano anual",
      price: money(p.annual.price_cents),
      period: "/ano",
      regular: regular(p.annual),
      notes: [
        ...(p.annual.savings_cents > 0
          ? [`Economize ${money(p.annual.savings_cents)} por ano.`]
          : []),
        ...(last
          ? [
              `Ou ${last.count}x de ${money(last.installment_cents)} no cartão (total ${money(last.total_cents)}).`,
            ]
          : []),
        "Não renova sozinho.",
      ],
    },
  ];
}

/** null = API fora do ar ou resposta estranha: o site não mostra preço. */
export async function fetchPlans(apiBase: string): Promise<CurrentPlans | null> {
  try {
    const res = await fetch(`${apiBase}/v1/plans`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as CurrentPlans;
    planCards(body); // formato inesperado cai no catch
    return Number.isFinite(body.monthly.price_cents) &&
      Number.isFinite(body.annual.price_cents)
      ? body
      : null;
  } catch {
    return null;
  }
}
