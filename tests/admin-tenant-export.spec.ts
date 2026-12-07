// @vitest-environment happy-dom
/**
 * RF-S3-UI — botão "Exportar dados (LGPD)" no detalhe do tenant
 * (SPEC-seguranca-lgpd v1.0.0). Componente MONTADO com api mockado:
 * clicar chama GET /v1/admin/tenants/:id/export e dispara o download
 * agenva-dados-<slug>.json (blob).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

const apiGet = vi.fn();

vi.mock("~/lib/api", () => ({
  api: { get: (...a: unknown[]) => apiGet(...a) },
  ApiError: class extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

import TenantDetailPage from "~/pages/admin/tenants/[id].vue";

const detail = {
  name: "Salão Bella",
  slug: "salao-bella",
  owner_name: "Ana",
  owner_email: "ana@teste.com",
  business_type: "barber",
  timezone: "America/Sao_Paulo",
  created_at: "2026-11-01T10:00:00Z",
  trial_ends_at: null,
  suspended_at: null,
  suspension_reason: null,
  subscription_status: "active",
};

const mountPage = async () => {
  const page = mount(TenantDetailPage, {
    global: {
      components: {
        NuxtLink: {
          props: ["to"],
          template: '<a :href="to"><slot /></a>',
        },
      },
      stubs: { TenantStatusBadge: true },
    },
    config: { warnHandler: () => {} },
  });
  await flushPromises();
  return page;
};

describe("tenant detail: export LGPD (RF-S3-UI)", () => {
  beforeEach(() => {
    const g = globalThis as unknown as Record<string, unknown>;
    apiGet.mockReset();
    apiGet.mockResolvedValueOnce(detail); // GET /tenants/:id
    apiGet.mockRejectedValueOnce(new Error("billing off")); // billing
    g.definePageMeta = () => {};
    g.useRoute = () => ({ params: { id: "t123" } });
    g.useHead = () => {};
    g.navigateTo = vi.fn();
    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock");
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it("botão presente com rótulo e ícone de download", async () => {
    const page = await mountPage();
    const btn = page.find("button");
    expect(btn.text()).toContain("Exportar dados (LGPD)");
    expect(btn.find("svg").exists()).toBe(true);
  });

  it("clicar chama a rota de export e baixa agenva-dados-<slug>.json", async () => {
    const clicks: { download: string; href: string }[] = [];
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(
      (tag: string, opts?: ElementCreationOptions) => {
        const el = origCreate(
          tag as keyof HTMLElementTagNameMap,
          opts as never,
        );
        if (tag === "a") {
          (el as HTMLAnchorElement).click = () =>
            clicks.push({
              download: (el as HTMLAnchorElement).download,
              href: (el as HTMLAnchorElement).href,
            });
        }
        return el;
      },
    );

    apiGet.mockResolvedValueOnce({ tenant: detail, clients: [] }); // export
    const page = await mountPage();
    await page.find("button").trigger("click");
    await flushPromises();

    expect(apiGet).toHaveBeenCalledWith("/v1/admin/tenants/t123/export");
    expect(clicks).toHaveLength(1);
    expect(clicks[0]!.download).toBe("agenva-dados-salao-bella.json");
    expect(clicks[0]!.href).toBe("blob:mock");
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(page.find(".error").exists()).toBe(false);
  });

  it("falha na export mostra erro humano sem quebrar a página", async () => {
    apiGet.mockRejectedValueOnce(
      Object.assign(new Error("rate limit"), { status: 429 }),
    );
    const page = await mountPage();
    await page.find("button").trigger("click");
    await flushPromises();
    expect(page.text()).toContain("Falha ao exportar");
  });
});
