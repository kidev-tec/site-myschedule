/**
 * SPEC-tickets-mvp RF-02 restante (AC-6 item 2) — /conta/chamados.
 * Fluxo completo do assinante com fixtures no formato da API (/v1/tickets*).
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  type MyTicket,
  type MyTicketDetail,
  replyNote,
  resolvedHint,
  subjectError,
  bodyError,
} from "../lib/tickets";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

/** Fixture igual ao GET /v1/tickets (serialize da API). */
const listFixture: MyTicket[] = [
  {
    id: "b1c2d3e4",
    protocol: "20261204-00001",
    subject: "Não consigo marcar atendimento",
    status: "in_progress",
    created_at: "2026-12-04T11:00:00.000Z",
    updated_at: "2026-12-04T12:30:00.000Z",
  },
  {
    id: "a0b1c2d3",
    protocol: "20261203-00007",
    subject: "Pagamento em dobro",
    status: "resolved",
    created_at: "2026-12-03T09:00:00.000Z",
    updated_at: "2026-12-03T18:00:00.000Z",
  },
  {
    id: "f4e5d6c7",
    protocol: "20261120-00012",
    subject: "Dúvida antiga",
    status: "closed",
    created_at: "2026-11-20T10:00:00.000Z",
    updated_at: "2026-11-22T10:00:00.000Z",
  },
];

/** Fixture igual ao GET /v1/tickets/:id (detalhe + thread). */
const detailFixture: MyTicketDetail = {
  ...listFixture[0]!,
  thread: [
    {
      id: "m1",
      author_role: "subscriber",
      body: "A agenda não deixa salvar um atendimento novo.",
      created_at: "2026-12-04T11:00:00.000Z",
    },
    {
      id: "m2",
      author_role: "staff",
      body: "Estamos verificando; qual versão do app você usa?",
      created_at: "2026-12-04T12:30:00.000Z",
    },
  ],
};

describe("meus chamados — página (AC-6 item 2)", () => {
  const f = "pages/conta/chamados.vue";
  it("existe, sessão do cliente (não admin), rotas da API do assinante", () => {
    expect(existsSync(resolve(root, f)), f).toBe(true);
    const src = read(f);
    expect(src).toContain("useCustomerStore");
    expect(src).not.toContain('middleware: "admin"');
    expect(src).toContain("/v1/tickets");
    expect(src).toContain("`/v1/tickets/${");
    expect(src).toContain("/messages");
  });

  it("lista protocolo, assunto, badge de status, cria, vê thread e responde", () => {
    const src = read(f);
    expect(src).toContain("TicketStatusBadge");
    expect(src).toContain("protocol");
    expect(src).toContain("textarea");
    expect(src).toContain('v-model="subject"');
    expect(src).toContain('v-model="body"');
    expect(src).toContain('v-model="reply"');
  });

  it("guarda de sessão: ensureInit antes de carregar", () => {
    const src = read(f);
    expect(src).toContain("customer.ensureInit()");
    expect(src).toContain("customer.useToken()");
  });

  it("resposta atrasada de outro chamado não troca o que está aberto", () => {
    const src = read(f);
    expect(src).toContain("if (selectedId === id) detail.value = found");
    expect(src.match(/detail\.value = (?!null)/g)).toHaveLength(1);
  });

  it("link Meus chamados no menu da conta do assinante", () => {
    expect(read("pages/assinatura.vue")).toContain("Meus chamados");
  });
});

describe("meus chamados — regras do assinante (RF-03)", () => {
  it("responde em aberto/em atendimento; resolved reabre; closed orienta novo chamado", () => {
    expect(replyNote("open")).toBeNull();
    expect(replyNote("in_progress")).toBeNull();
    expect(replyNote("resolved")).toBeNull(); // pode responder: reabre na API
    expect(replyNote("closed")).toBe(
      "Chamado encerrado. Abra um novo chamado.",
    );
    expect(replyNote("resolved", true)).toBe(
      "Este chamado está resolvido. Sua resposta o reabre.",
    );
  });

  it("página não esconde o form em resolved (F1): gating só p/ closed + hint informativo", () => {
    const src = read("pages/conta/chamados.vue");
    // a página NÃO passa o 2º arg que bloqueava resolved
    expect(src).toContain("replyNote(detail.value.status)");
    expect(src).not.toContain(
      "replyNote(detail.value.status, detail.value.status === 'resolved')",
    );
    // aviso de resolved aparece JUNTO ao form (hint), não no lugar
    expect(src).toContain("resolvedHint(detail.value.status)");
    expect(src).toMatch(/v-if="hint\(\)"[\s\S]{0,220}v-if="!note\(\)"/);
  });

  it("resolvedHint: aviso só em resolved", () => {
    expect(resolvedHint("resolved")).toBe(
      "Este chamado está resolvido. Sua resposta o reabre.",
    );
    expect(resolvedHint("open")).toBeNull();
    expect(resolvedHint("closed")).toBeNull();
  });
});

describe("meus chamados — validação (espelho da API)", () => {
  it("assunto 3–140", () => {
    expect(subjectError("ab")).toBeTruthy();
    expect(subjectError("  ")).toBeTruthy();
    expect(subjectError("a".repeat(141))).toBeTruthy();
    expect(subjectError("Ajuda com a agenda")).toBeNull();
    expect(subjectError("a".repeat(140))).toBeNull();
  });

  it("mensagem 5–2000", () => {
    expect(bodyError("oi")).toBeTruthy();
    expect(bodyError("")).toBeTruthy();
    expect(bodyError("a".repeat(2001))).toBeTruthy();
    expect(bodyError("Não consigo salvar o atendimento de hoje")).toBeNull();
    expect(bodyError("a".repeat(2000))).toBeNull();
  });
});

describe("meus chamados — fixtures do contrato da API", () => {
  it("protocolo AAAAMMDD-NNNNN e thread com papéis", () => {
    for (const t of listFixture) {
      expect(t.protocol).toMatch(/^\d{8}-\d{5}$/);
    }
    expect(detailFixture.thread.map((m) => m.author_role)).toEqual([
      "subscriber",
      "staff",
    ]);
    expect(new Set(listFixture.map((t) => t.status))).toEqual(
      new Set(["in_progress", "resolved", "closed"]),
    );
  });
});
