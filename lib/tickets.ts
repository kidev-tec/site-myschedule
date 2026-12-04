/**
 * Chamados do assinante (SPEC-tickets-mvp RF-02) — tipos e regras do
 * contrato /v1/tickets* (api-myschedule src/routes/tickets.ts).
 *
 * Regras de resposta (RF-03): assinante responde em open/in_progress;
 * responder um resolved o reabre (API); closed rejeita (400).
 */
export type MyTicket = {
  id: string;
  /** AAAAMMDD-NNNNN (sequencial do dia, único global) */
  protocol: string;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type MyTicketMessage = {
  id: string;
  author_role: "subscriber" | "staff";
  body: string;
  created_at: string;
};

export type MyTicketDetail = MyTicket & {
  thread: MyTicketMessage[];
};

export type MyTicketsPage = {
  items: MyTicket[];
};

const SUBJECT_MIN = 3;
const SUBJECT_MAX = 140;
const BODY_MIN = 5;
const BODY_MAX = 2000;

const trim = (s: string) => s.trim();

/** Espelho dos limites da API (POST /tickets e /messages). */
export function subjectError(text: string): string | null {
  const n = trim(text).length;
  if (n < SUBJECT_MIN || n > SUBJECT_MAX) {
    return "O assunto precisa ter entre 3 e 140 caracteres.";
  }
  return null;
}

export function bodyError(text: string): string | null {
  const n = trim(text).length;
  if (n < BODY_MIN || n > BODY_MAX) {
    return "A mensagem precisa ter entre 5 e 2000 caracteres.";
  }
  return null;
}

/**
 * Nota do chamado quando o assinante não pode responder.
 * null = pode responder (open, in_progress e resolved — resolved reabre).
 */
export function replyNote(status: string, resolved = false): string | null {
  if (status === "closed") return "Chamado encerrado. Abra um novo chamado.";
  if (resolved) return "Este chamado está resolvido. Sua resposta o reabre.";
  return null;
}

/**
 * Aviso informativo exibido JUNTO ao form de resposta (não no lugar):
 * resolved pode ser respondido — a API reabre o chamado.
 */
export function resolvedHint(status: string): string | null {
  if (status === "resolved") return "Este chamado está resolvido. Sua resposta o reabre.";
  return null;
}
