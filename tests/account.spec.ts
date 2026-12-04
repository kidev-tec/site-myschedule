import { readFileSync } from "node:fs";
import { areaOf } from "../lib/api";
import { describe, expect, it } from "vitest";
import {
  annualPayNote,
  authError,
  checkoutBody,
  cleanCpf,
  codeFromText,
  contractedPrice,
  newPaymentSeen,
  paidMark,
  dueLabel,
  planName,
  situation,
  type Subscription,
} from "../lib/account";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const plain = (s: string | null) => s?.replace(/\s/g, " ") ?? null;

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

describe("situação da assinatura", () => {
  it.each([
    [{}, "Ativa. Próximo vencimento: 10/01/2027."],
    [{ plan: "annual" as const }, "Ativa até 10/01/2027. Não renova sozinha."],
    [{ paid_until: null }, "Ativa."],
    [{ canceled: true }, "Cancelada. Você usa até 10/01/2027."],
    [{ canceled: true, status: "canceled" }, "Cancelada."],
    [
      { overdue: true, grace_until: "2027-01-13T15:00:00.000Z" },
      "Pagamento atrasado. Você usa normalmente até 13/01/2027.",
    ],
    [{ overdue: true, status: "past_due" }, "Pagamento atrasado. Você vê seus dados, mas não cria nem edita."],
    [{ status: "pilot" }, "Você está no período gratuito."],
    [{ status: "incomplete" }, "Você ainda não assinou."],
  ])("%o", (patch, text) => {
    expect(situation({ ...base, ...patch })).toBe(text);
  });

  it("preço contratado e nomes", () => {
    expect(plain(contractedPrice(base))).toBe("R$ 64,99/mês");
    expect(plain(contractedPrice({ ...base, plan: "annual", price_cents: 64990, installments: 12 }))).toBe(
      "R$ 649,90 em 12x",
    );
    expect(plain(contractedPrice({ ...base, plan: "annual", price_cents: 64990 }))).toBe("R$ 649,90");
    expect(contractedPrice({ ...base, price_cents: null })).toBeNull();
    expect(contractedPrice({ ...base, plan: null })).toBeNull();
    expect(planName("annual")).toBe("Plano anual");
    expect(planName("monthly")).toBe("Plano mensal");
    expect(planName(null)).toBe("Assinatura");
    expect(dueLabel("2026-12-10")).toBe("Vencimento: 10/12/2026");
    expect(dueLabel(null)).toBe("Assinatura AGENVA");
  });
});

describe("pagamento", () => {
  it("anual: à vista sem juros; parcelado mostra o total", () => {
    expect(annualPayNote(64990, null)).toBe("Pix, boleto ou cartão, sem juros.");
    expect(plain(annualPayNote(64990, { count: 12, installment_cents: 6000, total_cents: 72000 }))).toBe(
      "Só no cartão. Total: R$ 720,00 (R$ 70,10 de juros).",
    );
    expect(plain(annualPayNote(64990, { count: 3, installment_cents: 21663, total_cents: 64990 }))).toBe(
      "Só no cartão. Total: R$ 649,90.",
    );
  });

  it("CPF com ou sem máscara", () => {
    expect(cleanCpf("123.456.789-09")).toBe("12345678909");
    expect(cleanCpf("1234")).toBeNull();
  });

  it("corpo do pedido", () => {
    expect(checkoutBody("1", { plan: "monthly", installments: 12, expectedCents: 6499 })).toEqual({
      cpf_cnpj: "1",
      plan: "monthly",
      installments: 1,
      expected_cents: 6499,
    });
    expect(
      checkoutBody("1", { plan: "annual", installments: 3, expectedCents: 64990, promoCode: "K7M2QX9P" }),
    ).toEqual({ cpf_cnpj: "1", plan: "annual", installments: 3, expected_cents: 64990, promo_code: "K7M2QX9P" });
    expect(checkoutBody("1", { plan: "monthly", installments: 1 })).not.toHaveProperty("expected_cents");
  });

  it("código do link colado", () => {
    expect(codeFromText(" https://agenva.app.br/promo/k7m2qx9p/ ")).toBe("K7M2QX9P");
    expect(codeFromText("K7M2QX9P")).toBe("K7M2QX9P");
    expect(codeFromText("XK7M2QX9P")).toBeNull();
    expect(codeFromText("agenva.app.br")).toBeNull();
  });
});

describe("confirmação do pagamento", () => {
  const paid = (id: string) => ({ id, plan: "annual" as const, status: "paid" as const, value_cents: 1, due_date: null });

  it("plano já ativo: só confirma com pagamento novo ou validade nova", () => {
    const old = { ...base, payments: [paid("p1")] };
    const mark = paidMark(old);
    expect(newPaymentSeen(mark, old)).toBe(false);
    expect(newPaymentSeen(mark, { ...old, payments: [paid("p2"), paid("p1")] })).toBe(true);
    expect(newPaymentSeen(mark, { ...old, paid_until: "2028-01-10T15:00:00.000Z" })).toBe(true);
    // pagamento devolvido não conta como novo
    expect(
      newPaymentSeen(mark, { ...old, payments: [paid("p1"), { ...paid("p3"), status: "refunded" as const }] }),
    ).toBe(false);
  });

  it("sem plano em dia não confirma", () => {
    const now = { ...base, payments: [paid("p9")] };
    const none = paidMark({ ...base, status: "incomplete", paid_until: null });
    expect(newPaymentSeen(none, { ...now, status: "incomplete" })).toBe(false);
    expect(newPaymentSeen(none, { ...now, overdue: true })).toBe(false);
    expect(newPaymentSeen(none, now)).toBe(true);
    // sem retrato (consulta falhou): nunca confirma
    expect(newPaymentSeen(null, now)).toBe(false);
  });
});

describe("conta", () => {
  it("erros do login em português", () => {
    expect(authError("auth/invalid-credential")).toBe("E-mail ou senha incorretos.");
    expect(authError("auth/email-already-in-use")).toMatch(/Use Entrar/);
    expect(authError("auth/weak-password")).toMatch(/6 caracteres/);
    expect(authError("auth/too-many-requests")).toMatch(/Aguarde/);
    expect(authError("auth/popup-closed-by-user")).toMatch(/cancelado/);
    expect(authError("auth/popup-blocked")).toMatch(/bloqueou/);
    expect(authError("auth/account-exists-with-different-credential")).toMatch(/outro jeito/);
    expect(authError("auth/unauthorized-domain")).toMatch(/WhatsApp/);
    expect(authError("x")).toMatch(/internet/);
  });

  it("cada chamada usa o login da sua área", () => {
    expect(areaOf("/v1/admin/tenants")).toBe("admin");
    expect(areaOf("/v1/admin/billing/links")).toBe("admin");
    expect(areaOf("/v1/auth/sync")).toBe("customer");
    expect(areaOf("/v1/billing/checkout")).toBe("customer");
    expect(read("stores/customer.ts")).toMatch(/\}, "customer"\)/);
    expect(read("stores/auth.ts")).toMatch(/\}, "admin"\)/);
  });

  it("a conta do site não passa pela lista de administradores", () => {
    const src = read("stores/customer.ts");
    expect(src).not.toContain("isAllowedEmail");
    // sessão separada da do painel: o painel não derruba o cliente
    expect(src).toContain("getCustomerAuth");
    expect(src).not.toContain("getFirebaseAuth");
    expect(read("lib/firebase.ts")).toMatch(/initializeApp\([\s\S]*"customer"/);
    expect(src).toContain("/v1/auth/sync");
  });

  it("cancelar sem caixa de confirmação do navegador", () => {
    expect(read("pages/assinatura.vue")).not.toMatch(/confirm\(/);
  });
});

describe("privacidade e termos (abertos pelo app)", () => {
  it.each(["pages/privacidade.vue", "pages/termos.vue"])("%s: só a marca, sem menu nem links", (p) => {
    const src = read(p);
    expect(src).toContain("<LegalHeader />");
    expect(src).toContain("<LegalFooter />");
    expect(src).not.toMatch(/SiteHeader|SiteFooter|NuxtLink|<a\b/);
  });

  it.each(["components/LegalHeader.vue", "components/LegalFooter.vue"])("%s não tem links", (p) => {
    expect(read(p)).not.toMatch(/NuxtLink|<a\b|href/);
  });

  it("botão Voltar só para quem veio clicando no site", () => {
    const src = read("components/LegalHeader.vue");
    expect(src).toMatch(/v-if="cameFromSite"/);
    expect(src).toMatch(/history\.state\?\.back/);
    expect(src).toContain("router.back()");
  });

  it("os termos não mandam pagar no app nem citam a página de assinatura", () => {
    const md = read("content/legal/termos.md");
    expect(md).not.toMatch(/no app antes|Minha\s+assinatura|agenva\.app\.br/);
  });
});
