/** Links de promoção avulsa: endereço público e formulário do painel. */
import { fromLocalInput, moneyInput, parseHundredths, toLocalInput } from "./billing";
import type { PromoLink } from "./types-admin";

const CODE_RE = /^[2-9A-HJKMNP-Z]{8}$/;

/** Código válido em maiúsculas; qualquer outra coisa → null. */
export function promoCode(raw: unknown): string | null {
  const code = String(raw ?? "").trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

export const promoUrl = (siteUrl: string, code: string) =>
  `${siteUrl}/promo/${code}`;

/** Abre o app mesmo quando o endereço https não abriu sozinho. */
export const promoAppUrl = (code: string) => `agenva://app/promo/${code}`;

export const LINK_LABEL = {
  active: "Ativo",
  scheduled: "Agendado",
  ended: "Encerrado",
  sold_out: "Esgotado",
  off: "Desligado",
} as const;

export type LinkForm = {
  id: string | null;
  name: string;
  message: string;
  plan: "monthly" | "annual";
  price: string;
  cycles: string;
  installments: boolean;
  /** "12" = até 12x */
  maxInstallments: string;
  interestFree: boolean;
  emails: string;
  max: string;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
};

export function linkForm(l?: PromoLink): LinkForm {
  return {
    id: l?.id ?? null,
    name: l?.name ?? "",
    message: l?.message ?? "",
    plan: l?.plan ?? "monthly",
    price: moneyInput(l?.price_cents ?? null),
    cycles: l?.monthly_cycles ? String(l.monthly_cycles) : "",
    installments: l?.allow_installments ?? false,
    maxInstallments: String(l?.max_installments ?? 12),
    interestFree: l?.interest_free ?? false,
    emails: l?.emails.join("\n") ?? "",
    max: l?.max_paid ? String(l.max_paid) : "",
    startsAt: toLocalInput(l?.starts_at ?? new Date().toISOString()),
    endsAt: toLocalInput(l?.ends_at ?? null),
    enabled: l?.enabled ?? true,
  };
}

/** Corpo para a API ou a frase do que precisa corrigir. */
export function linkBody(f: LinkForm) {
  const price = parseHundredths(f.price);
  if (!price) return { error: "Escreva o preço assim: 29,90" };
  const starts = fromLocalInput(f.startsAt);
  if (!starts) return { error: "Informe quando o link começa a valer" };
  const parcels = f.plan === "annual" && f.installments;
  return {
    body: {
      name: f.name.trim(),
      message: f.message.trim(),
      plan: f.plan,
      price_cents: price,
      monthly_cycles:
        f.plan === "monthly" && f.cycles !== "" ? Number(f.cycles) : null,
      allow_installments: parcels,
      max_installments:
        parcels && f.maxInstallments !== "12" ? Number(f.maxInstallments) : null,
      interest_free: parcels && f.interestFree,
      emails: f.emails.split(/[\s,;]+/).filter(Boolean),
      max_paid: f.max === "" ? null : Number(f.max),
      starts_at: starts,
      ends_at: fromLocalInput(f.endsAt),
      enabled: f.enabled,
    },
  };
}
