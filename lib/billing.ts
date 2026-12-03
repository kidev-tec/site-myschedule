/** Conversões da página Planos e preços (valores em centavos na API). */
import type { Promotion } from "./types-admin";

export const PROMOTION_LABEL = {
  active: "Ativa agora",
  scheduled: "Agendada",
  ended: "Encerrada",
  off: "Desligada",
} as const;

export function money(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** 6499 → "64,99" (para o campo de texto). */
export function moneyInput(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");
}

/**
 * Número brasileiro com até 2 casas, ×100: "64,99" → 6499, "1.234,50" →
 * 123450. Vazio → null; texto inválido → NaN (nunca adivinha um preço).
 */
export function parseHundredths(text: string): number | null {
  const t = text.replace(/R\$|%|\s/g, "");
  if (t === "") return null;
  const clean = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)
    ? t.replaceAll(".", "").replace(",", ".")
    : t.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return Number.NaN;
  return Math.round(Number(clean) * 100);
}

/** ISO da API → valor de <input type="datetime-local"> no horário do navegador. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export type PromotionForm = {
  id: string | null;
  name: string;
  message: string;
  monthly: string;
  annual: string;
  cycles: string;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
};

export function promotionForm(p?: Promotion): PromotionForm {
  return {
    id: p?.id ?? null,
    name: p?.name ?? "",
    message: p?.message ?? "",
    monthly: moneyInput(p?.monthly_cents ?? null),
    annual: moneyInput(p?.annual_cents ?? null),
    cycles: p?.monthly_cycles ? String(p.monthly_cycles) : "",
    startsAt: toLocalInput(p?.starts_at ?? new Date().toISOString()),
    endsAt: toLocalInput(p?.ends_at ?? null),
    enabled: p?.enabled ?? false,
  };
}

/** Corpo para a API ou a frase do que precisa corrigir. */
export function promotionBody(f: PromotionForm) {
  const monthly = parseHundredths(f.monthly);
  const annual = parseHundredths(f.annual);
  if (Number.isNaN(monthly) || Number.isNaN(annual)) {
    return { error: "Escreva o preço assim: 29,90" };
  }
  const starts = fromLocalInput(f.startsAt);
  if (!starts) return { error: "Informe quando a promoção começa" };
  return {
    body: {
      name: f.name.trim(),
      message: f.message.trim(),
      monthly_cents: monthly,
      annual_cents: annual,
      monthly_cycles: f.cycles === "" ? null : Number(f.cycles),
      starts_at: starts,
      ends_at: fromLocalInput(f.endsAt),
      enabled: f.enabled,
    },
  };
}

export type SettingsForm = {
  monthly: string;
  annual: string;
  /** parcelas (2–12) → juros em %; vazio = não oferece */
  rates: Record<string, string>;
};

export function settingsBody(f: SettingsForm) {
  const monthly = parseHundredths(f.monthly);
  const annual = parseHundredths(f.annual);
  if (!monthly || !annual) return { error: "Escreva os preços assim: 64,99" };
  const rates: Record<string, number> = {};
  for (const [count, text] of Object.entries(f.rates)) {
    const rate = parseHundredths(text);
    if (rate === null) continue;
    if (Number.isNaN(rate)) {
      return { error: `Escreva os juros de ${count}x assim: 12,5` };
    }
    rates[count] = rate;
  }
  return {
    body: {
      monthly_cents: monthly,
      annual_cents: annual,
      installment_rates: rates,
    },
  };
}
