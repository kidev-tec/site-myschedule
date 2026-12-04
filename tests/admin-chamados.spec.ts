/**
 * SPEC-tickets-mvp AC-6 (front): /admin/chamados + nav + tipos + api.post.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { canReply, nextStatuses } from "../lib/ticket-status";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("admin-chamados front (AC-6)", () => {
	it("página /admin/chamados existe com middleware admin + rotas da API", () => {
		const f = "pages/admin/chamados.vue";
		expect(existsSync(resolve(root, f)), f).toBe(true);
		const src = read(f);
		expect(src).toContain('middleware: "admin"');
		expect(src).toContain("/v1/admin/tickets");
		expect(src).toContain("`/v1/admin/tickets/${");
		expect(src).toContain("/messages");
	});

	it("página tem filtro por status, busca, badge e resposta de staff", () => {
		const src = read("pages/admin/chamados.vue");
		expect(src).toContain('v-model="status"');
		expect(src).toContain('v-model="q"');
		expect(src).toContain("TicketStatusBadge");
		expect(src).toContain("textarea");
		expect(src).toContain("protocol");
	});

	it("AdminNav inclui Chamados", () => {
		expect(read("components/admin/AdminNav.vue")).toContain("Chamados");
	});

	it("tipos de tickets no types-admin", () => {
		const src = read("lib/types-admin.ts");
		expect(src).toContain("AdminTicket");
		expect(src).toContain("TicketMessage");
		expect(src).toContain("TicketsPage");
	});

	it("api.ts expõe post (responder chamado)", () => {
		expect(read("lib/api.ts")).toMatch(/post:\s*<T>/);
	});

	it("badge de status cobre os 4 estados", () => {
		const src = read("components/admin/TicketStatusBadge.vue");
		for (const s of ["open", "in_progress", "resolved", "closed"]) {
			expect(src).toContain(s);
		}
	});

	it("resposta atrasada de outro chamado não troca o que está aberto", () => {
		const src = read("pages/admin/chamados.vue");
		expect(src).toContain("if (selectedId === id) detail.value = found;");
		// só fetchDetail escreve o detalhe carregado
		expect(src.match(/detail\.value = (?!null)/g)).toHaveLength(1);
	});

	it("só oferece as transições que a API aceita", () => {
		const offered = ["open", "in_progress", "resolved", "closed"].flatMap((s) =>
			nextStatuses(s).map((t) => `${s}→${t.value}`),
		);
		expect(offered.sort()).toEqual(
			[
				"open→in_progress",
				"in_progress→resolved",
				"resolved→closed",
				"resolved→open",
				"closed→open",
			].sort(),
		);
		expect(nextStatuses(undefined)).toEqual([]);
	});

	it("só permite responder chamado aberto ou em atendimento", () => {
		expect(canReply("open")).toBe(true);
		expect(canReply("in_progress")).toBe(true);
		expect(canReply("resolved")).toBe(false);
		expect(canReply("closed")).toBe(false);
		expect(read("pages/admin/chamados.vue")).toContain(
			'v-if="canReply(detail.status)"',
		);
	});
});
