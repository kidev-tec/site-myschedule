/**
 * SPEC-metrics-dashboard AC-9 (front): /admin é dashboard de KPIs com todos
 * os blocos + CSV por bloco; /admin/tenants mantém a lista; menu ganha
 * "Visão geral" e "Estabelecimentos". Padrão da casa: asserts de fonte.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("admin-metrics front (AC-9)", () => {
	it("/admin é o dashboard: middleware admin, rota da API e blocos", () => {
		const src = read("pages/admin/index.vue");
		expect(src).toContain('middleware: "admin"');
		expect(src).toContain("/v1/admin/metrics");
		for (const bloco of [
			"MRR",
			"Inadimplência",
			"Churn 30d",
			"LTV",
			"Funil",
			"Coortes de retenção",
			"Uso por estabelecimento",
			"Chamados",
			"Ranking de planos",
			"Super users",
		]) {
			expect(src).toContain(bloco);
		}
	});

	it("dashboard exporta CSV por bloco (ADR-M8) com lib/csv", () => {
		const src = read("pages/admin/index.vue");
		for (const fn of [
			"csvTop", "csvFunnel", "csvCohorts", "csvUsage", "csvTickets",
			"csvPlans", "csvSuperUsers",
		]) {
			expect(src).toContain(fn);
		}
		expect(src).toContain("downloadCsv");
		expect(src).toContain("toCsv");
	});

	it("funil alterna janela 30d/acumulado; uso sinaliza risco de churn", () => {
		const src = read("pages/admin/index.vue");
		expect(src).toContain('"last_30d"');
		expect(src).toContain('"all_time"');
		expect(src).toContain("usage_declining");
		expect(src).toContain("risco de churn");
	});

	it("estados: skeleton (não spinner), erro com retry, empty states", () => {
		const src = read("pages/admin/index.vue");
		expect(src).toContain("skel");
		expect(src).toContain("Tentar de novo");
		expect(src).toContain("Sem coortes ainda");
		expect(src).toContain("Sem uso registrado");
	});

	it("tipos Metrics* espelham o contrato §5", () => {
		const src = read("lib/types-admin.ts");
		for (const t of [
			"MetricsResponse", "MetricsTop", "MetricsMeta", "MetricsFunnelWindow",
			"MetricsCohort", "MetricsUsage", "MetricsUsageItem", "MetricsTickets",
			"MetricsSuperUser",
		]) {
			expect(src).toContain(t);
		}
	});

	it("KpiCard existe com label/valor/hint e estado de alerta", () => {
		const src = read("components/admin/KpiCard.vue");
		expect(src).toContain("label");
		expect(src).toContain("value");
		expect(src).toContain("hint");
		expect(src).toContain("warn");
	});

	it("AC-9 lista de tenants: /admin/tenants mantém comportamento (busca, filtro, paginação, detalhe)", () => {
		const f = "pages/admin/tenants/index.vue";
		expect(existsSync(resolve(root, f)), f).toBe(true);
		const src = read(f);
		expect(src).toContain('middleware: "admin"');
		expect(src).toContain("/v1/admin/tenants?");
		expect(src).toContain('v-model="q"');
		expect(src).toContain('v-model="status"');
		expect(src).toContain("PaginationControl");
		expect(src).toContain("`/admin/tenants/${t.id}`");
		expect(src).toContain("TenantStatusBadge");
	});

	it("menu: Visão geral (/admin) + Estabelecimentos (/admin/tenants)", () => {
		const src = read("components/admin/AdminNav.vue");
		expect(src).toContain('label: "Visão geral"');
		expect(src).toContain('to: "/admin/tenants"');
		expect(src).toContain('label: "Estabelecimentos"');
	});

	it("sem emoji nos arquivos novos (padrão Lucide inline)", () => {
		for (const f of [
			"pages/admin/index.vue",
			"components/admin/KpiCard.vue",
			"lib/csv.ts",
		]) {
			expect(read(f)).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
		}
	});
});
