<script setup lang="ts">
/**
 * /admin/chamados — painel de chamados do suporte (SPEC-tickets-mvp AC-6).
 * Lista com filtro/busca → detalhe com thread, resposta de staff e
 * transição de status (cadeia validada na API).
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { api, ApiError } from "~/lib/api";
import type { TicketsPage, TicketDetail, AdminTicket } from "~/lib/types-admin";
import { canReply, nextStatuses } from "~/lib/ticket-status";
import TicketStatusBadge from "~/components/admin/TicketStatusBadge.vue";
import PaginationControl from "~/components/admin/PaginationControl.vue";

definePageMeta({ ssr: false, middleware: "admin", layout: "admin" });

const page = ref(1);
const pageSize = 20;
const q = ref("");
const status = ref("");
const data = ref<TicketsPage | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

const detail = ref<TicketDetail | null>(null);
const detailLoading = ref(false);
const reply = ref("");
const sending = ref(false);
const actionError = ref<string | null>(null);

const transitions = () => nextStatuses(detail.value?.status);

let debounce: ReturnType<typeof setTimeout> | undefined;
function onSearch() {
	clearTimeout(debounce);
	debounce = setTimeout(() => {
		page.value = 1;
		void load();
	}, 250);
}
onBeforeUnmount(() => clearTimeout(debounce));

/** Corrida de listas: resposta atrasada de um load() antigo é descartada. */
let loadSeq = 0;

async function load() {
	const seq = ++loadSeq;
	loading.value = true;
	error.value = null;
	try {
		const params = new URLSearchParams({
			page: String(page.value),
			page_size: String(pageSize),
		});
		if (q.value.trim()) params.set("q", q.value.trim());
		if (status.value) params.set("status", status.value);
		const found = await api.get<TicketsPage>(
			`/v1/admin/tickets?${params.toString()}`,
		);
		if (seq !== loadSeq) return;
		data.value = found;
	} catch (e) {
		if (seq !== loadSeq) return;
		error.value =
			e instanceof ApiError ? e.message : "Falha ao carregar chamados.";
	} finally {
		if (seq === loadSeq) loading.value = false;
	}
}

/** Chamado escolhido por último: resposta atrasada de outro é descartada. */
let selectedId: string | null = null;

async function fetchDetail(id: string) {
	const found = await api.get<TicketDetail>(`/v1/admin/tickets/${id}`);
	if (selectedId === id) detail.value = found;
}

async function open(t: AdminTicket) {
	selectedId = t.id;
	// some com o chamado anterior: não dá para responder no lugar errado
	detail.value = null;
	actionError.value = null;
	reply.value = "";
	detailLoading.value = true;
	try {
		await fetchDetail(t.id);
	} catch (e) {
		if (selectedId === t.id) {
			actionError.value =
				e instanceof ApiError ? e.message : "Falha ao abrir chamado.";
		}
	} finally {
		if (selectedId === t.id) detailLoading.value = false;
	}
}
function closeDetail() {
	selectedId = null;
	detail.value = null;
	detailLoading.value = false;
	actionError.value = null;
}

async function sendReply() {
	if (!detail.value || reply.value.trim().length < 5 || sending.value) return;
	const id = detail.value.id;
	sending.value = true;
	actionError.value = null;
	try {
		await api.post(`/v1/admin/tickets/${id}/messages`, {
			body: reply.value.trim(),
		});
		// trocou de chamado enquanto enviava: não apaga o rascunho do novo
		if (selectedId === id) {
			reply.value = "";
			await fetchDetail(id);
		}
		void load();
	} catch (e) {
		if (selectedId === id) {
			actionError.value =
				e instanceof ApiError ? e.message : "Falha ao enviar resposta.";
		}
	} finally {
		sending.value = false;
	}
}

async function patchStatus(next: string) {
	if (!detail.value) return;
	const id = detail.value.id;
	actionError.value = null;
	try {
		await api.patch(`/v1/admin/tickets/${id}`, {
			status: next,
		});
		await fetchDetail(id);
		void load();
	} catch (e) {
		if (selectedId === id) {
			actionError.value =
				e instanceof ApiError ? e.message : "Falha ao mudar status.";
		}
	}
}

function fmt(iso: string | null) {
	return iso ? new Date(iso).toLocaleString("pt-BR") : "—";
}
function fmtDate(iso: string | null) {
	return iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";
}
/** Prévia truncada da última mensagem da thread (SPEC RF-03). */
function preview(body: string | null) {
	if (!body) return "—";
	const t = body.trim();
	return t.length > 60 ? `${t.slice(0, 57)}…` : t;
}
function go(p: number) {
	page.value = p;
	void load();
}

onMounted(load);
</script>

<template>
  <section>
    <h1>Chamados</h1>

    <div
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </div>

    <div class="filters">
      <input
        v-model="q"
        placeholder="Buscar por assunto, protocolo ou estabelecimento…"
        @input="onSearch"
      >
      <select
        v-model="status"
        @change="page = 1; load()"
      >
        <option value="">
          Todos os status
        </option>
        <option value="open">
          Aberto
        </option>
        <option value="in_progress">
          Em atendimento
        </option>
        <option value="resolved">
          Resolvido
        </option>
        <option value="closed">
          Encerrado
        </option>
      </select>
    </div>

    <div
      v-if="loading && !data"
      class="skeleton"
      aria-busy="true"
    >
      <div
        v-for="i in 5"
        :key="i"
        class="sk-row"
      />
    </div>
    <div
      v-else-if="data && data.items.length === 0"
      class="empty"
    >
      Nenhum chamado encontrado.
    </div>

    <table
      v-else-if="data"
      class="list"
    >
      <thead>
        <tr>
          <th>Protocolo</th>
          <th>Estabelecimento</th>
          <th>Assunto</th>
          <th>Status</th>
          <th>Última mensagem</th>
          <th>Aberto em</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="t in data.items"
          :key="t.id"
          :class="{ sel: detail && detail.id === t.id }"
        >
          <td data-label="Protocolo">
            <button
              type="button"
              class="proto"
              :title="'Abrir chamado ' + t.protocol"
              @click="open(t)"
            >
              {{ t.protocol }}
            </button>
          </td>
          <td data-label="Estabelecimento">
            {{ t.business_name }}
          </td>
          <td data-label="Assunto">
            {{ t.subject }}
          </td>
          <td data-label="Status">
            <TicketStatusBadge :status="t.status" />
          </td>
          <td
            data-label="Última mensagem"
            class="preview"
          >
            {{ preview(t.last_message) }}
          </td>
          <td data-label="Aberto em">
            {{ fmtDate(t.created_at) }}
          </td>
        </tr>
      </tbody>
    </table>

    <PaginationControl
      v-if="data && data.total > pageSize"
      :page="data.page"
      :page-size="data.page_size"
      :total="data.total"
      @change="go"
    />

    <div
      v-if="!detail && detailLoading"
      class="empty"
    >
      Abrindo chamado…
    </div>
    <div
      v-else-if="!detail && actionError"
      class="error"
      role="alert"
    >
      {{ actionError }}
    </div>

    <aside
      v-if="detail"
      class="detail"
      aria-label="Detalhe do chamado"
    >
      <header class="dhead">
        <div>
          <strong>{{ detail.subject }}</strong>
          <span class="proto">{{ detail.protocol }}</span>
          <TicketStatusBadge :status="detail.status" />
        </div>
        <button
          type="button"
          class="fechar"
          title="Fechar detalhe"
          @click="closeDetail"
        >
          ×
        </button>
      </header>

      <div
        v-if="detailLoading"
        class="empty"
      >
        Carregando thread…
      </div>
      <ol class="thread">
        <li
          v-for="m in detail.thread"
          :key="m.id"
          :class="m.author_role"
        >
          <span class="who">{{ m.author_role === "staff" ? "Suporte" : "Assinante" }}</span>
          <p>{{ m.body }}</p>
          <time :datetime="m.created_at">{{ fmt(m.created_at) }}</time>
        </li>
      </ol>

      <div
        v-if="canReply(detail.status)"
        class="reply"
      >
        <textarea
          v-model="reply"
          rows="3"
          placeholder="Responder como suporte (mínimo 5 caracteres)…"
          :disabled="sending"
        />
        <button
          type="button"
          class="primario"
          :disabled="reply.trim().length < 5 || sending"
          @click="sendReply"
        >
          Responder
        </button>
      </div>
      <p
        v-else
        class="closed-note"
      >
        {{ detail.status === "resolved" ? "Chamado resolvido" : "Chamado encerrado" }} — reabra para responder.
      </p>

      <footer class="actions">
        <button
          v-for="t in transitions()"
          :key="t.value"
          type="button"
          @click="patchStatus(t.value)"
        >
          {{ t.label }}
        </button>
      </footer>

      <div
        v-if="actionError"
        class="error"
        role="alert"
      >
        {{ actionError }}
      </div>
    </aside>
  </section>
</template>

<style scoped>
h1 {
	margin: 0 0 16px;
}
.filters {
	display: flex;
	gap: 8px;
	margin-bottom: 12px;
	flex-wrap: wrap;
}
.filters input {
	flex: 1;
	min-width: 240px;
}
.error {
	padding: 10px 12px;
	border: 1px solid #fca5a5;
	background: #fef2f2;
	color: #991b1b;
	border-radius: 8px;
	margin-bottom: 12px;
}
.empty {
	padding: 24px;
	text-align: center;
	opacity: 0.7;
}
.list {
	width: 100%;
	border-collapse: collapse;
}
.list th,
.list td {
	text-align: left;
	padding: 8px 10px;
	border-bottom: 1px solid var(--border);
	font-size: 14px;
}
.list tr.sel td {
	background: rgba(59, 130, 246, 0.08);
}
button {
	cursor: pointer;
	border: 1px solid var(--border);
	background: var(--card);
	border-radius: 8px;
	padding: 6px 12px;
	font-size: 13px;
	color: inherit;
}
button:hover {
	filter: brightness(0.97);
}
button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}
.proto {
	font-family: ui-monospace, monospace;
}
.detail {
	margin-top: 20px;
	border: 1px solid var(--border);
	border-radius: 12px;
	padding: 14px 16px;
}
.dhead {
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 8px;
}
.dhead > div {
	display: flex;
	gap: 8px;
	align-items: center;
	flex-wrap: wrap;
}
.fechar {
	font-size: 18px;
	line-height: 1;
	padding: 2px 10px;
}
.thread {
	list-style: none;
	padding: 0;
	margin: 14px 0;
	max-height: 320px;
	overflow-y: auto;
	display: flex;
	flex-direction: column;
	gap: 10px;
}
.thread li {
	border: 1px solid var(--border);
	border-radius: 10px;
	padding: 8px 12px;
	max-width: 85%;
}
.thread li.staff {
	align-self: flex-end;
	background: rgba(59, 130, 246, 0.08);
}
.thread li.subscriber {
	align-self: flex-start;
	background: var(--card);
}
.thread .who {
	font-size: 11px;
	font-weight: 700;
	opacity: 0.7;
	text-transform: uppercase;
	letter-spacing: 0.04em;
}
.thread p {
	margin: 4px 0;
	white-space: pre-wrap;
	font-size: 14px;
}
.thread time {
	font-size: 11px;
	opacity: 0.6;
}
.reply {
	display: flex;
	gap: 8px;
	align-items: flex-end;
}
.reply textarea {
	flex: 1;
	resize: vertical;
	padding: 8px 10px;
	border-radius: 8px;
	border: 1px solid var(--border);
	background: var(--card);
	color: inherit;
	font: inherit;
}
.primario {
	background: #2563eb;
	border-color: #2563eb;
	color: #fff;
}
.actions {
	display: flex;
	gap: 8px;
	margin-top: 12px;
	flex-wrap: wrap;
}
.closed-note {
	font-size: 13px;
	opacity: 0.7;
}
.preview {
	max-width: 260px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.skeleton .sk-row {
	height: 2.4rem;
	border-radius: 8px;
	margin-bottom: 0.6rem;
	background: linear-gradient(90deg, #edf2f7 25%, #f7fafc 50%, #edf2f7 75%);
	background-size: 200% 100%;
	animation: shimmer 1.2s infinite;
}
@keyframes shimmer {
	to {
		background-position: -200% 0;
	}
}
@media (max-width: 767px) {
	.list,
	.list thead,
	.list tbody,
	.list tr,
	.list td {
		display: block;
	}
	.list thead {
		display: none;
	}
	.list tr {
		border: 1px solid var(--border);
		border-radius: 10px;
		margin-bottom: 0.6rem;
		padding: 0.4rem;
	}
	.list td {
		border: none;
	}
	.list td::before {
		content: attr(data-label);
		display: block;
		font-size: 11px;
		font-weight: 700;
		opacity: 0.6;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.preview {
		max-width: none;
		white-space: normal;
	}
}
</style>
