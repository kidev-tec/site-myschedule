<script setup lang="ts">
/**
 * Dashboard de KPIs (SPEC-metrics-dashboard RF-04) — "visão de dono de SaaS
 * de manhã". MRR, inadimplência, churn, funil, coortes, uso por tenant com
 * detector de churn, tickets e rankings. CSV por bloco (ADR-M8, client-side).
 * Leitura: nenhum dado novo é coletado (LGPD art. 6º III).
 */
import { computed, onMounted, ref } from "vue";
import { api, ApiError } from "~/lib/api";
import { toCsv, downloadCsv } from "~/lib/csv";
import type { MetricsResponse } from "~/lib/types-admin";
import KpiCard from "~/components/admin/KpiCard.vue";
import TenantStatusBadge from "~/components/admin/TenantStatusBadge.vue";
import PaginationControl from "~/components/admin/PaginationControl.vue";

definePageMeta({ ssr: false, middleware: "admin", layout: "admin" });

const data = ref<MetricsResponse | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const usagePage = ref(1);

/** janela do funil: 30d (default) ou acumulado */
const window = ref<"last_30d" | "all_time">("last_30d");
const funnel = computed(() =>
	data.value ? data.value.funnel[window.value] : null,
);

async function load() {
	loading.value = true;
	error.value = null;
	try {
		data.value = await api.get<MetricsResponse>(
			`/v1/admin/metrics?page=${usagePage.value}`,
		);
	} catch (e) {
		error.value =
			e instanceof ApiError ? e.message : "Falha ao carregar métricas.";
	} finally {
		loading.value = false;
	}
}

onMounted(load);

function money(cents: number) {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}
function pct1(v: number) {
	return `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}%`;
}
function fmtDate(iso: string | null) {
	return iso ? new Date(iso).toLocaleString("pt-BR") : "—";
}

/* ---------- CSV por bloco (ADR-M8) ---------- */

function csvTop() {
	if (!data.value) return;
	const t = data.value.top;
	downloadCsv(
		"agenva-kpis",
		toCsv(
			["métrica", "valor"],
			[
				["Total de estabelecimentos", t.total_tenants],
				["Ativos", t.active],
				["Past due", t.past_due],
				["Trial", t.trial],
				["Incomplete", t.incomplete],
				["Piloto", t.pilot],
				["Cancelados (total)", t.canceled_total],
				["Suspensos", t.suspended],
				["MRR", money(t.mrr_cents)],
				["MRR em risco", money(t.mrr_at_risk_cents)],
				["Inadimplência %", pct1(t.past_due_pct)],
				["Churn 30d (contagem)", t.churn_30d_count],
				["Churn 30d %", pct1(t.churn_30d_rate)],
				["LTV médio (estimativa)", money(t.ltv_avg_cents)],
			],
		),
	);
}

function csvFunnel() {
	if (!funnel.value) return;
	const f = funnel.value;
	downloadCsv(
		"agenva-funil",
		toCsv(
			["etapa", "quantidade", "conversão %"],
			[
				["Signups", f.signups, pct1(100)],
				["Checkout iniciado", f.checkout_started, pct1(f.signup_to_checkout_pct)],
				["Pagou", f.paid, pct1(f.signup_to_paid_pct)],
			],
		),
	);
}

function csvCohorts() {
	if (!data.value) return;
	const cols = Math.max(0, ...data.value.cohorts.map((c) => c.retained.length));
	const headers = ["coorte", "signups", ...Array.from({ length: cols }, (_, k) => `mês ${k}`)];
	const rows = data.value.cohorts.map((c) => [
		c.cohort_month,
		c.signups,
		...c.retained,
	]);
	downloadCsv("agenva-coortes", toCsv(headers, rows));
}

function csvUsage() {
	if (!data.value) return;
	downloadCsv(
		"agenva-uso",
		toCsv(
			[
				"nome", "e-mail owner", "status", "suspenso",
				"appts 30d", "appts 30d anteriores", "appts 14d", "appts 14d anteriores",
				"em queda", "no-show %", "clientes", "gcal", "whatsapp pro", "finanças",
			],
			data.value.usage.items.map((i) => [
				i.name, i.owner_email, i.subscription_status, i.suspended ? "sim" : "não",
				i.appts_last_30d, i.appts_prev_30d, i.appts_last_14d, i.appts_prev_14d,
				i.usage_declining ? "sim" : "não", i.noshow_pct, i.clients,
				i.gcal_connected ? "sim" : "não",
				i.whatsapp_pro ? "sim" : "não",
				i.finance_used ? "sim" : "não",
			]),
		),
	);
}

function csvTickets() {
	if (!data.value) return;
	const t = data.value.tickets;
	downloadCsv(
		"agenva-chamados",
		toCsv(
			["métrica", "valor"],
			[
				["Criados 30d", t.created_30d],
				["Abertos agora", t.open_now],
				["Em andamento", t.in_progress_now],
				["Resolvidos 30d", t.resolved_30d],
				["1ª resposta média (min)", t.avg_first_response_min ?? "sem resposta"],
				["Resolvidos ≤48h %", pct1(t.resolved_48h_pct)],
			],
		),
	);
}

function csvPlans() {
	if (!data.value) return;
	const rows: (string | number)[][] = [];
	for (const [plan, byStatus] of Object.entries(data.value.rankings.plans)) {
		for (const [status, count] of Object.entries(byStatus)) {
			rows.push([plan, status, count]);
		}
	}
	downloadCsv("agenva-planos", toCsv(["plano", "status", "quantidade"], rows));
}

function csvSuperUsers() {
	if (!data.value) return;
	downloadCsv(
		"agenva-super-users",
		toCsv(
			["nome", "e-mail", "appts 30d"],
			data.value.rankings.super_users.map((s) => [
				s.name, s.owner_email, s.appts_last_30d,
			]),
		),
	);
}
</script>

<template>
  <section class="dash">
    <header class="head">
      <h1>Visão geral</h1>
      <button
        type="button"
        class="btn"
        :disabled="loading"
        @click="load"
      >
        <svg
          class="ico"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
        Atualizar
      </button>
    </header>

    <p
      v-if="error"
      class="error"
    >
      {{ error }}
      <button
        type="button"
        class="btn"
        @click="load"
      >
        Tentar de novo
      </button>
    </p>

    <template v-if="loading && !data">
      <div class="grid skeleton">
        <div
          v-for="i in 6"
          :key="i"
          class="skel"
        />
      </div>
    </template>

    <template v-else-if="data">
      <p class="meta">
        Gerado em {{ fmtDate(data.meta.generated_at) }} — preço-base
        {{ money(data.meta.plan_value_cents) }}/mês. {{ data.meta.churn_note }}.
      </p>

      <!-- Topo: cards KPI -->
      <div class="grid">
        <KpiCard
          label="MRR"
          :value="money(data.top.mrr_cents)"
          :hint="`${data.top.active} ativos`"
        />
        <KpiCard
          label="Inadimplência"
          :value="pct1(data.top.past_due_pct)"
          :hint="`${money(data.top.mrr_at_risk_cents)} em risco`"
          :warn="data.top.past_due > 0"
        />
        <KpiCard
          label="Churn 30d"
          :value="pct1(data.top.churn_30d_rate)"
          :hint="`${data.top.churn_30d_count} cancelamentos`"
          :warn="data.top.churn_30d_count > 0"
        />
        <KpiCard
          label="Ativos vs teste"
          :value="`${data.top.active} / ${data.top.trial + data.top.pilot + data.top.incomplete}`"
          hint="trial, piloto e incompletos"
        />
        <KpiCard
          label="LTV médio (estimativa)"
          :value="money(data.top.ltv_avg_cents)"
          hint="sem histórico de pagamentos no banco"
        />
        <KpiCard
          label="Estabelecimentos"
          :value="String(data.top.total_tenants)"
          :hint="`${data.top.suspended} suspensos`"
        />
      </div>
      <div class="row">
        <button
          type="button"
          class="btn"
          @click="csvTop"
        >
          Exportar KPIs (CSV)
        </button>
      </div>

      <!-- Funil -->
      <h2>
        Funil
        <span class="toggle">
          <button
            type="button"
            :class="{ on: window === 'last_30d' }"
            @click="window = 'last_30d'"
          >30 dias</button>
          <button
            type="button"
            :class="{ on: window === 'all_time' }"
            @click="window = 'all_time'"
          >Acumulado</button>
        </span>
        <button
          type="button"
          class="btn small"
          @click="csvFunnel"
        >
          CSV
        </button>
      </h2>
      <template v-if="funnel">
        <div
          v-for="(stage, idx) in [
            { label: 'Signups', n: funnel.signups },
            { label: 'Checkout iniciado', n: funnel.checkout_started },
            { label: 'Pagou', n: funnel.paid },
          ]"
          :key="stage.label"
          class="fstage"
        >
          <span class="flabel">{{ stage.label }}</span>
          <div class="fbar">
            <div
              class="ffill"
              :style="{ width: funnel.signups ? `${(stage.n / funnel.signups) * 100}%` : '0%' }"
            />
          </div>
          <span class="fnum">{{ stage.n }}</span>
          <span
            v-if="idx > 0"
            class="fconv"
          >{{
            idx === 1 ? pct1(funnel.signup_to_checkout_pct) : pct1(funnel.signup_to_paid_pct)
          }}</span>
        </div>
      </template>

      <!-- Coortes -->
      <h2>
        Coortes de retenção
        <button
          type="button"
          class="btn small"
          @click="csvCohorts"
        >
          CSV
        </button>
      </h2>
      <p
        v-if="data.cohorts.length === 0"
        class="empty"
      >
        Sem coortes ainda.
      </p>
      <div
        v-else
        class="scroll"
      >
        <table class="heat">
          <thead>
            <tr>
              <th>Coorte</th>
              <th>Signups</th>
              <th
                v-for="(_, k) in Math.max(0, ...data.cohorts.map((c) => c.retained.length))"
                :key="k"
              >
                mês {{ k }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in data.cohorts"
              :key="c.cohort_month"
            >
              <td>{{ c.cohort_month }}</td>
              <td>{{ c.signups }}</td>
              <td
                v-for="(r, k) in c.retained"
                :key="k"
                :title="`${r} de ${c.signups} com ≥1 agendamento no mês ${k}`"
              >
                <span
                  class="cell"
                  :style="{ opacity: c.signups ? 0.15 + (r / c.signups) * 0.85 : 0 }"
                >{{ r }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note">
        Retenção = ≥1 agendamento (sem bloqueios) no mês.
      </p>

      <!-- Uso por tenant -->
      <h2>
        Uso por estabelecimento
        <button
          type="button"
          class="btn small"
          @click="csvUsage"
        >
          CSV
        </button>
      </h2>
      <p
        v-if="data.usage.items.length === 0"
        class="empty"
      >
        Sem uso registrado.
      </p>
      <div
        v-else
        class="scroll"
      >
        <table>
          <thead>
            <tr>
              <th>Nome</th><th>Status</th><th>Appts 30d</th><th>Tendência</th>
              <th>No-show</th><th>Clientes</th><th>Features</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="i in data.usage.items"
              :key="i.business_id"
            >
              <td>
                <NuxtLink :to="`/admin/tenants/${i.business_id}`">
                  {{ i.name }}
                </NuxtLink>
                <span
                  v-if="i.usage_declining"
                  class="risk"
                  title="Uso caindo: 14d atuais menos da metade dos 14d anteriores"
                >risco de churn</span>
              </td>
              <td>
                <TenantStatusBadge
                  :suspended-at="i.suspended ? '1' : null"
                  :subscription-status="i.subscription_status"
                />
              </td>
              <td>
                {{ i.appts_last_30d }}
                <span class="muted">({{ i.appts_prev_30d }} antes)</span>
              </td>
              <td>
                <span v-if="i.appts_last_30d > i.appts_prev_30d">↑</span>
                <span v-else-if="i.appts_last_30d < i.appts_prev_30d">↓</span>
                <span v-else>→</span>
              </td>
              <td>{{ pct1(i.noshow_pct) }}</td>
              <td>{{ i.clients }}</td>
              <td class="feats">
                <span
                  v-if="i.gcal_connected"
                  title="Google Calendar conectado"
                >GCal</span>
                <span
                  v-if="i.whatsapp_pro"
                  title="WhatsApp Pro ativo"
                >WA Pro</span>
                <span
                  v-if="i.finance_used"
                  title="Módulo finanças em uso"
                >Finanças</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationControl
        v-if="data.usage.total > data.usage.page_size"
        :page="data.usage.page"
        :page-size="data.usage.page_size"
        :total="data.usage.total"
        @change="(p) => { usagePage = p; load(); }"
      />

      <!-- Tickets -->
      <h2>
        Chamados
        <button
          type="button"
          class="btn small"
          @click="csvTickets"
        >
          CSV
        </button>
      </h2>
      <div class="grid small-cards">
        <KpiCard
          label="Criados 30d"
          :value="String(data.tickets.created_30d)"
        />
        <KpiCard
          label="Abertos agora"
          :value="String(data.tickets.open_now + data.tickets.in_progress_now)"
          :hint="`${data.tickets.in_progress_now} em andamento`"
          :warn="data.tickets.open_now > 0"
        />
        <KpiCard
          label="1ª resposta média"
          :value="data.tickets.avg_first_response_min === null ? '—' : `${data.tickets.avg_first_response_min} min`"
        />
        <KpiCard
          label="Resolvidos ≤ 48h"
          :value="pct1(data.tickets.resolved_48h_pct)"
        />
      </div>

      <!-- Rankings -->
      <h2>
        Ranking de planos
        <button
          type="button"
          class="btn small"
          @click="csvPlans"
        >
          CSV
        </button>
      </h2>
      <div class="scroll">
        <table>
          <thead>
            <tr><th>Plano</th><th>Status</th><th>Quantidade</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="row in Object.entries(data.rankings.plans).flatMap(([plan, byStatus]) => Object.entries(byStatus).map(([status, count]) => ({ plan, status, count })))"
              :key="`${row.plan}-${row.status}`"
            >
              <td>{{ row.plan }}</td>
              <td>{{ row.status }}</td>
              <td>{{ row.count }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>
        Super users (base Sean Ellis)
        <button
          type="button"
          class="btn small"
          @click="csvSuperUsers"
        >
          CSV
        </button>
      </h2>
      <p
        v-if="data.rankings.super_users.length === 0"
        class="empty"
      >
        Sem estabelecimentos com uso nos últimos 30 dias.
      </p>
      <div
        v-else
        class="scroll"
      >
        <table>
          <thead>
            <tr><th>Nome</th><th>E-mail</th><th>Appts 30d</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="s in data.rankings.super_users"
              :key="s.business_id"
            >
              <td>{{ s.name }}</td>
              <td>{{ s.owner_email ?? "—" }}</td>
              <td>{{ s.appts_last_30d }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note">
        Top 20% por uso — lista para a pesquisa PMF (meta ≥ 40% "muito
        desapontado" se parasse de usar).
      </p>
    </template>
  </section>
</template>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 1rem; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
h1, h2 { margin: 0; color: #0b2239; }
h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.05rem; margin-top: .8rem; }
.meta, .note { font-size: .8rem; color: #7a8a9a; margin: 0; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: .8rem; }
.small-cards { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.row { display: flex; justify-content: flex-end; }
.btn {
	display: inline-flex; align-items: center; gap: .4rem;
	padding: .45rem .8rem; border: 1px solid #136fd0; border-radius: 8px;
	background: #fff; color: #136fd0; font: inherit; font-size: .88rem;
	cursor: pointer; transition: background .15s, color .15s;
}
.btn:hover { background: #136fd0; color: #fff; }
.btn:disabled { opacity: .5; cursor: wait; }
.btn.small { padding: .25rem .55rem; font-size: .78rem; }
.ico { width: 15px; height: 15px; }
.error { color: #b00020; display: flex; gap: .8rem; align-items: center; }

.toggle { display: inline-flex; border: 1px solid #ccc; border-radius: 8px; overflow: hidden; }
.toggle button { border: none; background: #fff; padding: .25rem .6rem; font: inherit; font-size: .8rem; cursor: pointer; }
.toggle button.on { background: #136fd0; color: #fff; }

.fstage { display: flex; align-items: center; gap: .7rem; }
.flabel { width: 130px; font-size: .85rem; color: #34495e; }
.fbar { flex: 1; background: #eef2f7; border-radius: 6px; height: 22px; overflow: hidden; }
.ffill { background: #136fd0; height: 100%; border-radius: 6px; transition: width .3s; }
.fnum { font-weight: 650; font-variant-numeric: tabular-nums; width: 34px; text-align: right; }
.fconv { font-size: .78rem; color: #7a8a9a; width: 52px; }

.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .45rem .5rem; border-bottom: 1px solid #eef2f7; font-size: .88rem; }
.heat td .cell { display: inline-block; min-width: 34px; padding: .15rem .3rem; border-radius: 5px; background: #136fd0; color: #fff; text-align: center; font-variant-numeric: tabular-nums; }
.muted { color: #9db8d4; font-size: .78rem; }
.risk {
	display: inline-block; margin-left: .45rem; padding: .1rem .45rem;
	background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca;
	border-radius: 999px; font-size: .72rem;
}
.feats span {
	display: inline-block; margin-right: .3rem; padding: .1rem .4rem;
	background: #eef6ff; color: #136fd0; border-radius: 5px; font-size: .74rem;
}
.empty { color: #7a8a9a; font-size: .88rem; }

.skeleton .skel { height: 92px; border-radius: 10px; background: linear-gradient(90deg, #f1f5f9 25%, #e6edf4 50%, #f1f5f9 75%); background-size: 200% 100%; animation: shim 1.2s infinite; }
@keyframes shim { to { background-position: -200% 0; } }

@media (max-width: 767px) {
	.flabel { width: 90px; }
	table, thead, tbody, tr, th, td { display: block; }
	thead { display: none; }
	tr { border: 1px solid #eef2f7; border-radius: 8px; margin-bottom: .5rem; padding: .3rem; }
	td { border: none; }
}
</style>
