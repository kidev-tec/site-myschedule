/**
 * Regras de status do chamado — espelho da API (VALID_TRANSITIONS em
 * api-myschedule/src/routes/admin.ts): open → in_progress → resolved → closed,
 * com reabertura de resolved/closed para open.
 */
export type TicketTransition = { value: string; label: string };

const NEXT_STATUSES: Record<string, TicketTransition[]> = {
	open: [{ value: "in_progress", label: "Em atendimento" }],
	in_progress: [{ value: "resolved", label: "Resolver" }],
	resolved: [
		{ value: "closed", label: "Encerrar" },
		{ value: "open", label: "Reabrir" },
	],
	closed: [{ value: "open", label: "Reabrir" }],
};

export function nextStatuses(status: string | undefined): TicketTransition[] {
	return NEXT_STATUSES[status ?? ""] ?? [];
}

/** A API recusa resposta do suporte em chamado resolvido ou encerrado. */
export function canReply(status: string | undefined): boolean {
	return status === "open" || status === "in_progress";
}
