/** Textos da página Assinantes do painel. */
import { money } from "./billing";
import type { SubscriberListItem } from "./types-admin";

/** "Mensal · R$ 29,90/mês", "Anual · R$ 649,90 em 12x". */
export function subscriberPlan(s: SubscriberListItem): string {
  if (!s.plan) return "—";
  const name = s.plan === "annual" ? "Anual" : "Mensal";
  if (s.price_cents === null) return name;
  if (s.plan === "monthly") return `${name} · ${money(s.price_cents)}/mês`;
  const n = s.installments ?? 1;
  return `${name} · ${money(s.price_cents)}${n > 1 ? ` em ${n}x` : ""}`;
}

/** Situação em português; cancelada pode estar em uso até o fim do pago. */
export function subscriberSituation(s: SubscriberListItem): string {
  if (s.canceled) return s.status === "active" ? "Cancelada (em uso)" : "Cancelada";
  if (s.status === "active") return "Em dia";
  if (s.status === "past_due") return "Vencida";
  return s.status;
}
