import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { linkBody, linkForm, promoAppUrl, promoCode, promoUrl } from "../lib/promo-links";
import type { PromoLink } from "../lib/types-admin";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const link: PromoLink = {
  id: "l1",
  code: "K7M2QX9P",
  name: "Amigos",
  message: "Só para você",
  plan: "monthly",
  price_cents: 1990,
  monthly_cycles: 6,
  allow_installments: false,
  max_installments: null,
  interest_free: false,
  emails: ["a@b.com", "c@d.com"],
  max_paid: 10,
  starts_at: "2026-12-01T12:00:00.000Z",
  ends_at: null,
  enabled: true,
  status: "active",
  opened: 0,
  checkout: 0,
  paid: 0,
};

describe("endereços", () => {
  it("só aceita código válido", () => {
    expect(promoCode("k7m2qx9p")).toBe("K7M2QX9P");
    for (const bad of ["", "K7M2", "K7M2QX9O", "<script>", undefined]) {
      expect(promoCode(bad)).toBeNull();
    }
    expect(promoUrl("https://agenva.app.br", link.code)).toBe("https://agenva.app.br/promo/K7M2QX9P");
    expect(promoAppUrl(link.code)).toBe("agenva://app/promo/K7M2QX9P");
  });
});

describe("formulário", () => {
  it("editar sem mexer manda os mesmos dados", () => {
    const { body } = linkBody(linkForm(link));
    expect(link).toMatchObject(body!);
  });

  it("cada opção só vai no plano dela", () => {
    const f = { ...linkForm(link), installments: true };
    expect(linkBody({ ...f, maxInstallments: "6", interestFree: true }).body).toMatchObject({
      monthly_cycles: 6,
      allow_installments: false,
      max_installments: null,
      interest_free: false,
    });
    expect(
      linkBody({ ...f, plan: "annual", maxInstallments: "6", interestFree: true }).body,
    ).toMatchObject({ allow_installments: true, max_installments: 6, interest_free: true });
    expect(linkBody({ ...f, plan: "annual" }).body).toMatchObject({
      monthly_cycles: null,
      allow_installments: true,
    });
  });

  it("e-mails por linha, vírgula ou espaço; limite vazio = sem limite", () => {
    const f = { ...linkForm(), price: "19,90", emails: "a@b.com, c@d.com\n e@f.com" };
    expect(linkBody(f).body).toMatchObject({
      emails: ["a@b.com", "c@d.com", "e@f.com"],
      max_paid: null,
    });
  });

  it("preço ou início ruim não passa", () => {
    const f = { ...linkForm(), price: "19,90" };
    expect(linkBody({ ...f, price: "x" }).error).toBeTruthy();
    expect(linkBody({ ...f, price: "" }).error).toBeTruthy();
    expect(linkBody({ ...f, startsAt: "" }).error).toBeTruthy();
  });
});

describe("abrir o app", () => {
  it("Android e iPhone autorizam o app certo no endereço /promo", () => {
    const android = JSON.parse(read("public/.well-known/assetlinks.json"));
    expect(android[0].target.package_name).toBe("com.minhaagenda.minha_agenda_app");
    expect(android[0].target.sha256_cert_fingerprints[0]).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
    const ios = JSON.parse(read("public/.well-known/apple-app-site-association"));
    expect(ios.applinks.details[0]).toEqual({
      appIDs: ["QN5U3D5244.com.minhaagenda.minhaAgendaApp"],
      components: [{ "/": "/promo/*" }],
    });
  });

  it("painel protegido e no menu; sem confirmação do sistema", () => {
    const src = read("pages/admin/links.vue");
    expect(src).toContain('middleware: "admin"');
    expect(src).not.toMatch(/confirm\(/);
    expect(read("components/admin/AdminNav.vue")).toContain("/admin/links");
  });
});
