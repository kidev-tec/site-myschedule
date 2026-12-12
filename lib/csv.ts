/**
 * CSV client-side (SPEC-metrics-dashboard ADR-M8/RF-06) — Excel pt-BR:
 * BOM UTF-8, `;` como separador, decimal vírgula. Zero endpoint novo.
 */

// SEC-1: células iniciando com = + - @ viram fórmula no Excel/LibreOffice —
// prefixo ' neutraliza (OWASP CSV injection). Escapa ; aspas e quebras.
const esc = (v: string) => {
	const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
	return /[;"\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const cell = (v: string | number | null | undefined) => {
	if (v === null || v === undefined) return "";
	if (typeof v === "number") return String(v).replace(".", ",");
	return esc(v);
};

/** Monta o CSV (sem BOM): headers + linhas. */
export function toCsv(headers: string[], rows: (string | number | null)[][]): string {
	const lines = [headers.map(cell).join(";")];
	for (const r of rows) lines.push(r.map(cell).join(";"));
	return lines.join("\r\n");
}

/** Dispara o download no browser (BOM UTF-8 é o que o Excel pt-BR espera). */
export function downloadCsv(filename: string, csv: string) {
	const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
	a.click();
	URL.revokeObjectURL(url);
}
