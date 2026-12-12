/**
 * Área do cliente no site (/assinatura e /promo/CODIGO).
 *
 * O app das lojas não vende o plano (regras da Apple e do Google): criar a
 * conta, assinar, pagar, cancelar e usar links de promoção acontecem aqui.
 * As regras de preço e de quem pode pagar são da API; o site só mostra.
 */
import { money } from "./billing";

export type Installment = {
  count: number;
  installment_cents: number;
  total_cents: number;
};

export type Subscription = {
  status: string;
  plan: "monthly" | "annual" | null;
  paid_until: string | null;
  price_cents: number | null;
  regular_cents: number | null;
  promo_cycles: number | null;
  installments: number | null;
  overdue: boolean;
  grace_until: string | null;
  canceled: boolean;
  can_pay: boolean;
  can_cancel: boolean;
  /** SPEC-retenção §5: URL única da assinatura (a API manda; o site não hardcoda). */
  subscription_url?: string | null;
  payments: {
    id: string;
    plan: "monthly" | "annual";
    status: "paid" | "overdue" | "refunded";
    value_cents: number | null;
    due_date: string | null;
  }[];
};

export type PromoOffer = {
  code: string;
  message: string;
  plan: "monthly" | "annual";
  price_cents: number;
  regular_cents: number;
  monthly_cycles: number | null;
  installments: Installment[];
  ends_at: string | null;
};

/** ISO → "10/12/2027" no horário do Brasil. */
export function brDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export const planName = (plan: string | null) =>
  plan === "annual" ? "Plano anual" : plan === "monthly" ? "Plano mensal" : "Assinatura";

/** GET /v1/me (SPEC-retenção §5 — campos que o site usa). */
export type Me = {
  retention_opt_in: boolean;
};

/**
 * Banner de conta (SPEC-retenção RF-R7): aparece quando a assinatura não é
 * ativa simples — degustação, incompleta, atrasada ou cancelada.
 */
export function engagementVisible(d: Subscription): boolean {
  return d.status !== "active" || d.overdue || d.canceled;
}

/** Situação em uma frase, sem termo técnico (igual ao app antes). */
export function situation(d: Subscription): string {
  const until = brDay(d.paid_until);
  const grace = brDay(d.grace_until);
  const active = d.status === "active";
  if (d.canceled) {
    return active && until ? `Cancelada. Você usa até ${until}.` : "Cancelada.";
  }
  if (d.overdue) {
    return active && grace
      ? `Pagamento atrasado. Você usa normalmente até ${grace}.`
      : "Pagamento atrasado. Você vê seus dados, mas não cria nem edita.";
  }
  if (d.status === "pilot") return "Você está no período gratuito.";
  if (!active) return "Você ainda não assinou.";
  if (!until) return "Ativa.";
  return d.plan === "annual"
    ? `Ativa até ${until}. Não renova sozinha.`
    : `Ativa. Próximo vencimento: ${until}.`;
}

/** Preço contratado, para mostrar abaixo da situação. */
export function contractedPrice(d: Subscription): string | null {
  if (d.price_cents === null) return null;
  if (d.plan === "monthly") return `${money(d.price_cents)}/mês`;
  if (d.plan === "annual") {
    const n = d.installments ?? 1;
    return n > 1 ? `${money(d.price_cents)} em ${n}x` : money(d.price_cents);
  }
  return null;
}

/** "2026-12-10" → "Vencimento: 10/12/2026" (data sem hora, sem fuso). */
export function dueLabel(date: string | null): string {
  const parts = date?.split("-") ?? [];
  return parts.length === 3
    ? `Vencimento: ${parts[2]}/${parts[1]}/${parts[0]}`
    : "Assinatura AGENVA";
}

export const PAYMENT_LABEL = {
  paid: "Pago",
  overdue: "Atrasado",
  refunded: "Devolvido",
} as const;

type PaidState = Pick<Subscription, "status" | "overdue" | "paid_until" | "payments">;

/** Retrato do que já estava pago antes de abrir a cobrança. */
export function paidMark(s: PaidState): string {
  const ids = s.payments.filter((p) => p.status === "paid").map((p) => p.id).sort();
  return `${s.paid_until ?? ""}|${ids.join(",")}`;
}

/**
 * O pagamento desta cobrança caiu? Só vale se algo mudou desde o retrato
 * (validade nova ou pagamento novo): quem já tinha plano ativo e está
 * renovando não pode ver "confirmado" antes de pagar.
 */
export function newPaymentSeen(before: string | null, now: PaidState): boolean {
  // sem retrato não dá para saber o que é novo: nunca confirma
  if (before === null) return false;
  return now.status === "active" && !now.overdue && paidMark(now) !== before;
}

/** Texto embaixo da escolha de parcelas do anual. */
export function annualPayNote(priceCents: number, chosen: Installment | null): string {
  if (!chosen) return "Pix, boleto ou cartão, sem juros.";
  const interest = chosen.total_cents - priceCents;
  return `Só no cartão. Total: ${money(chosen.total_cents)}${
    interest > 0 ? ` (${money(interest)} de juros)` : ""
  }.`;
}

/** Só os números do CPF; null se não tiver 11. */
export function cleanCpf(text: string): string | null {
  const digits = text.replace(/\D/g, "");
  return digits.length === 11 ? digits : null;
}

export type Order = {
  plan: "monthly" | "annual";
  /** 1 = à vista */
  installments: number;
  /** total mostrado na tela: se o preço mudou, a API avisa em vez de cobrar outro */
  expectedCents?: number;
  promoCode?: string;
};

export function checkoutBody(cpf: string, o: Order) {
  return {
    cpf_cnpj: cpf,
    plan: o.plan,
    installments: o.plan === "annual" ? o.installments : 1,
    ...(o.expectedCents === undefined ? {} : { expected_cents: o.expectedCents }),
    ...(o.promoCode ? { promo_code: o.promoCode } : {}),
  };
}

/** Link inteiro ou só o código → código; inválido → null. */
export function codeFromText(text: string): string | null {
  const m = text.trim().match(/(?:^|\/)([2-9A-HJKMNP-Za-hjkmnp-z]{8})\/?$/);
  return m ? m[1]!.toUpperCase() : null;
}

/** Erros do Firebase em frases simples (conta do cliente). */
export function authError(code: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "E-mail ou senha incorretos.";
    case "auth/email-already-in-use":
      return "Já existe uma conta com este e-mail. Use Entrar.";
    case "auth/weak-password":
      return "A senha precisa ter pelo menos 6 caracteres.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde alguns minutos.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Login com Google cancelado.";
    case "auth/popup-blocked":
      return "O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.";
    case "auth/account-exists-with-different-credential":
      return "Este e-mail já entra de outro jeito. Tente com e-mail e senha.";
    case "auth/unauthorized-domain":
      return "Login indisponível neste endereço. Fale com a gente pelo WhatsApp.";
    default:
      return "Não foi possível entrar. Confira a internet e tente de novo.";
  }
}
