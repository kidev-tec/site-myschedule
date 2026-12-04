/**
 * SPEC-metrics-dashboard RF-06/AC9 — lib/csv (unit, real):
 * BOM, `;`, decimal vírgula, escape de `;`/aspas/quebra, download.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { toCsv, downloadCsv } from "../lib/csv";

describe("toCsv", () => {
	it("separador ; e decimal vírgula (Excel pt-BR)", () => {
		expect(
			toCsv(["métrica", "valor"], [["MRR", 8970], ["pct", 25.5]]),
		).toBe("métrica;valor\r\nMRR;8970\r\npct;25,5");
	});

	it("escape de ; e aspas dentro do valor", () => {
		expect(toCsv(["a"], [['com ; ponto'], ['com "aspas"']])).toBe(
			'a\r\n"com ; ponto"\r\n"com ""aspas"""',
		);
	});

	it("SEC-1: células = + - @ ganham prefixo ' (CSV injection)", () => {
		for (const danger of ["=1+1", "+2", "-3", "@cmd"]) {
			expect(toCsv(["a"], [[danger]])).toBe(`a\r\n'${danger}`);
		}
		// combina com escape de ; (prefere prefixar ANTES de citar)
		expect(toCsv(["a"], [["=SOMA(1;2)"]])).toBe('a\r\n"\'=SOMA(1;2)"');
		// valor comum inalterado
		expect(toCsv(["a"], [["ok"]])).toBe("a\r\nok");
	});

	it("null/undefined viram vazio; quebra de linha escapada", () => {
		expect(toCsv(["a", "b"], [[null, "linha1\nlinha2"]])).toBe(
			"a;b\r\n;\"linha1\nlinha2\"",
		);
	});
});

describe("downloadCsv", () => {
	afterEach(() => vi.restoreAllMocks());

	it("monta Blob com BOM UTF-8, filename .csv, clique e revoke", () => {
		const blobParts: string[] = [];
		const createObjectURL = vi.fn(() => "blob:url");
		const revokeObjectURL = vi.fn();
		const click = vi.fn();
		let href = "";
		vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
		vi.stubGlobal("Blob", class {
			constructor(parts: string[]) {
				blobParts.push(...parts);
			}
		});
		vi.stubGlobal("document", {
			createElement: () => ({
				set href(v: string) {
					href = v;
				},
				click,
			}),
		});
		downloadCsv("agenva-kpis", "a;b\r\n1;2");
		expect(blobParts).toEqual(["\uFEFFa;b\r\n1;2"]);
		expect(href).toBe("blob:url");
		expect(click).toHaveBeenCalled();
		expect(revokeObjectURL).toHaveBeenCalledWith("blob:url");
	});

	it("adiciona .csv quando falta", () => {
		const createObjectURL = vi.fn(() => "blob:url");
		const revokeObjectURL = vi.fn();
		const click = vi.fn();
		let name = "";
		vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
		vi.stubGlobal("Blob", class {});
		vi.stubGlobal("document", {
			createElement: () => ({
				set download(v: string) { name = v; },
				click,
			}),
		});
		downloadCsv("agenva-kpis", "x");
		expect(name).toBe("agenva-kpis.csv");
	});
});
