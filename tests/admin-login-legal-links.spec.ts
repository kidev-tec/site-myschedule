// @vitest-environment happy-dom
/**
 * RF-S6 — links legais no login do painel (SPEC-seguranca-lgpd v1.0.0).
 * Componente MONTADO (receita da skill agenva-web-admin — specs que só
 * leem fonte não validam AC de render): o HTML renderizado precisa
 * conter href="/privacidade" e href="/termos" com target=_blank.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount } from "@vue/test-utils";

vi.mock("~/stores/auth", () => ({
  useAuthStore: () => ({
    login: vi.fn(),
    error: null,
    loading: false,
  }),
}));

import LoginPage from "~/pages/admin/login.vue";

const mountLogin = () =>
  mount(LoginPage, {
    global: {
      components: {
        NuxtLink: {
          props: ["to"],
          template: '<a :href="to"><slot /></a>',
        },
        ClientOnly: { template: "<div><slot /></div>" },
      },
    },
    config: { warnHandler: () => {} },
  });

describe("login: links legais (RF-S6)", () => {
  beforeEach(() => {
    const g = globalThis as unknown as Record<string, unknown>;
    g.definePageMeta = () => {};
    g.useHead = () => {};
    g.navigateTo = vi.fn();
  });

  it("renderiza Política de Privacidade · Termos de Uso abaixo do hint", () => {
    const wrapper = mountLogin();
    const html = wrapper.html();
    expect(html).toContain('href="/privacidade"');
    expect(html).toContain('href="/termos"');
    expect(wrapper.text()).toContain("Política de Privacidade");
    expect(wrapper.text()).toContain("Termos de Uso");
    expect(wrapper.text()).toContain("·");
  });

  it("links abrem em nova aba (target=_blank) — não tiram o admin do login", () => {
    const wrapper = mountLogin();
    const links = wrapper.findAll('a[href="/privacidade"], a[href="/termos"]');
    expect(links).toHaveLength(2);
    expect(wrapper.html()).toContain('target="_blank"');
  });
});
