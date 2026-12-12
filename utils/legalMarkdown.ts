/**
 * Markdown mínimo e seguro para os documentos legais (RF-S3).
 *
 * Estratégia: ESCAPAR TODO o texto primeiro, depois aplicar tags de uma
 * lista-branca (h2, negrito, item de lista, parágrafo). Nada vira HTML
 * sem passar pelo escape — v-html seguro por construção.
 */

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** Inline: `**negrito**` → <strong> (aplicado APÓS o escape). */
function inline(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/** `## 1. Dados que coletamos` → `dados-que-coletamos` (âncora do TOC). */
export function slugifyHeading(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^[\d.]+\s*/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export interface LegalSection {
  id: string
  title: string
}

/** Extrai as seções (## Título) para o sumário/TOC das páginas legais. */
export function extractToc(md: string): LegalSection[] {
  const sections: LegalSection[] = []
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd()
    if (line.startsWith('## ')) {
      const title = line.slice(3).trim()
      sections.push({ id: slugifyHeading(title), title })
    }
  }
  return sections
}

/** Linha separadora de tabela markdown: `|---|---|`. */
const isTableSeparator = (cells: string[]) =>
  cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c.trim()))

/**
 * Bloco de linhas `| a | b |` → <table> (escape já aplicado às linhas).
 * Primeira linha = cabeçalho; linha `|---|` é descartada.
 */
function renderTableBlock(lines: string[]): string {
  const rows = lines.map((l) =>
    l
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim()),
  )
  const body: string[][] = []
  let header: string[] | null = null
  for (const cells of rows) {
    if (isTableSeparator(cells)) continue
    if (header === null) {
      header = cells
      continue
    }
    body.push(cells)
  }
  const th =
    header === null
      ? ''
      : `<thead><tr>${header.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>`
  const tbody = `<tbody>${body
    .map(
      (cells) =>
        `<tr>${cells.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`,
    )
    .join('')}</tbody>`
  return `<table>${th}${tbody}</table>`
}

export function renderLegalMarkdown(md: string): string {
  const lines = escapeHtml(md).split('\n')
  const out: string[] = []
  let inList = false
  let tableBlock: string[] = []

  const closeList = () => {
    if (inList) {
      out.push('</ul>')
      inList = false
    }
  }

  const closeTable = () => {
    if (tableBlock.length > 0) {
      out.push(renderTableBlock(tableBlock))
      tableBlock = []
    }
  }

  for (const raw of lines) {
    const line = raw.trimEnd()

    // tabela markdown (bloco de linhas iniciadas por |)
    if (line.trim().startsWith('|')) {
      closeList()
      tableBlock.push(line)
      continue
    }
    closeTable()

    if (line.trim() === '') {
      closeList()
      continue
    }

    // ## título (com âncora para o sumário)
    if (line.startsWith('## ')) {
      closeList()
      const title = line.slice(3).trim()
      out.push(`<h2 id="${slugifyHeading(title)}">${inline(title)}</h2>`)
      continue
    }

    // item de lista
    if (line.startsWith('- ')) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inline(line.slice(2).trim())}</li>`)
      continue
    }

    // parágrafo (uma linha = um parágrafo, como no texto de origem)
    closeList()
    out.push(`<p>${inline(line)}</p>`)
  }

  closeList()
  closeTable()
  return out.join('\n')
}

export interface LegalHeader {
  title: string
  date: string
  body: string
}

/**
 * Extrai o cabeçalho (título em **negrito** + data em *itálico*) dos
 * documentos legais; a página renderiza h1/data com estilo próprio.
 */
export function extractLegalHeader(md: string): LegalHeader {
  const lines = md.split('\n')
  let title = ''
  let date = ''
  let titleIdx = -1
  let dateIdx = -1

  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const t = lines[i]!.trim()
    if (titleIdx === -1 && /^\*\*(.+)\*\*$/.test(t)) {
      title = t.slice(2, -2)
      titleIdx = i
      continue
    }
    if (titleIdx !== -1 && dateIdx === -1 && /^\*([^*].*)\*$/.test(t)) {
      date = t.slice(1, -1)
      dateIdx = i
      break
    }
  }

  const bodyStart = (dateIdx !== -1 ? dateIdx : titleIdx) + 1
  return {
    title: title || 'Documento legal',
    date: date || 'Última atualização: desconhecida',
    body: lines.slice(bodyStart).join('\n').trim(),
  }
}
