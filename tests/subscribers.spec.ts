import { describe, expect, it } from "vitest";
import { subscriberPlan, subscriberSituation } from "../lib/subscribers";
import type { SubscriberListItem } from "../lib/types-admin";

const plain = (s: string) => s.replace(/\s/g, " ");
const base: SubscriberListItem = {
  id: "b1",
  business_id: "b1",
  business_name: "Studio",
  owner_email: "a@b.com",
  plan: "monthly",
  status: "active",
  canceled: false,
  price_cents: 2990,
  installments: null,
  platform: "asaas",
  external_id: "sub_1",
  expires_at: "2027-01-10T15:00:00.000Z",
};

describe("assinantes no painel", () => {
  it("plano e preço contratado", () => {
    expect(plain(subscriberPlan(base))).toBe("Mensal · R$ 29,90/mês");
    expect(plain(subscriberPlan({ ...base, plan: "annual", price_cents: 64990, installments: 12 }))).toBe(
      "Anual · R$ 649,90 em 12x",
    );
    expect(plain(subscriberPlan({ ...base, plan: "annual", price_cents: 64990 }))).toBe("Anual · R$ 649,90");
    expect(subscriberPlan({ ...base, price_cents: null })).toBe("Mensal");
    expect(subscriberPlan({ ...base, plan: null })).toBe("—");
  });

  it("situação em português", () => {
    expect(subscriberSituation(base)).toBe("Em dia");
    expect(subscriberSituation({ ...base, status: "past_due" })).toBe("Vencida");
    expect(subscriberSituation({ ...base, canceled: true })).toBe("Cancelada (em uso)");
    expect(subscriberSituation({ ...base, canceled: true, status: "canceled" })).toBe("Cancelada");
    expect(subscriberSituation({ ...base, status: "incomplete" })).toBe("incomplete");
  });
});
