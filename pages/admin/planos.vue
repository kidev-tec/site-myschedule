<script setup lang="ts">
/**
 * /admin/planos — preços padrão, promoções, juros do parcelamento e
 * vencimentos. O que está aqui é o que o site mostra e cobra.
 */
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { api, ApiError } from "~/lib/api";
import {
  money,
  moneyInput,
  PROMOTION_LABEL,
  promotionBody,
  promotionForm,
  settingsBody,
  type PromotionForm,
  type SettingsForm,
} from "~/lib/billing";
import type {
  AuditEntry,
  AuditPage,
  BillingOverview,
  BillingPanel,
  Promotion,
} from "~/lib/types-admin";

definePageMeta({ ssr: false, middleware: "admin", layout: "admin" });

const COUNTS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

const data = ref<BillingPanel | null>(null);
const overview = ref<BillingOverview["items"]>([]);
const history = ref<AuditEntry[]>([]);
const overviewFailed = ref(false);
const historyFailed = ref(false);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const saving = ref(false);
const confirming = ref<{
  title: string;
  lines: string[];
  run: () => Promise<boolean>;
} | null>(null);
const confirmButton = ref<{ focus(): void } | null>(null);

const settings = reactive<SettingsForm>({ monthly: "", annual: "", rates: {} });
const form = ref<PromotionForm | null>(null);

function message(e: unknown, fallback: string) {
  return e instanceof ApiError ? e.message : fallback;
}

async function load() {
  error.value = null;
  try {
    data.value = await api.get<BillingPanel>("/v1/admin/billing");
    const s = data.value.settings;
    settings.monthly = moneyInput(s.monthly_cents);
    settings.annual = moneyInput(s.annual_cents);
    settings.rates = Object.fromEntries(
      COUNTS.map((n) => {
        const rate = s.installment_rates[n];
        return [n, rate === undefined ? "" : moneyInput(rate)];
      }),
    );
  } catch (e) {
    error.value = message(e, "Falha ao carregar os preços.");
    return;
  }
  // complementos: se falharem, os preços continuam editáveis
  const [due, ...logs] = await Promise.allSettled([
    api.get<BillingOverview>("/v1/admin/billing/overview"),
    ...Object.keys(ACTION).map((what) =>
      api.get<AuditPage>(`/v1/admin/audit-log?what=${what}&page_size=10`),
    ),
  ]);
  overviewFailed.value = due.status === "rejected";
  historyFailed.value = logs.some((l) => l.status === "rejected");
  if (due.status === "fulfilled") {
    overview.value = (due.value as BillingOverview).items;
  }
  history.value = logs
    .flatMap((l) => (l.status === "fulfilled" ? (l.value as AuditPage).items : []))
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    .slice(0, 10);
}

/** Salva, recarrega e mostra o resultado. */
async function save(run: () => Promise<unknown>, ok: string) {
  if (saving.value) return false;
  saving.value = true;
  error.value = null;
  notice.value = null;
  try {
    await run();
    await load();
    // `load` mostra o próprio erro; o que foi salvo continua salvo
    notice.value = ok;
    return true;
  } catch (e) {
    error.value = message(e, "Não foi possível salvar.");
    return false;
  } finally {
    saving.value = false;
  }
}

function saveSettings() {
  // aviso antigo não pode esconder um erro novo
  notice.value = null;
  const out = settingsBody(settings);
  if (!out.body) {
    error.value = out.error;
    return;
  }
  const { body } = out;
  const rates = Object.entries(body.installment_rates);
  error.value = null;
  confirming.value = {
    title: "Salvar preços padrão e juros?",
    lines: [
      `Mensal: ${money(body.monthly_cents)}`,
      `Anual: ${money(body.annual_cents)}`,
      `Parcelas: ${rates.map(([n, r]) => `${n}x com ${moneyInput(r)}%`).join(", ") || "nenhuma"}`,
      "Vale para novas assinaturas. Quem já assinou não muda.",
    ],
    run: () =>
      save(
        () => api.patch("/v1/admin/billing/settings", body),
        "Preços salvos.",
      ),
  };
}

async function savePromotion() {
  // aviso antigo não pode esconder um erro novo
  notice.value = null;
  const f = form.value;
  if (!f) return;
  const out = promotionBody(f);
  if (!out.body) {
    error.value = out.error;
    return;
  }
  const { body } = out;
  const ok = await save(
    () =>
      f.id
        ? api.patch(`/v1/admin/billing/promotions/${f.id}`, body)
        : api.post("/v1/admin/billing/promotions", body),
    "Promoção salva.",
  );
  if (ok) form.value = null;
}

function toggle(p: Promotion) {
  notice.value = null;
  error.value = null;
  confirming.value = {
    title: p.enabled ? `Desligar "${p.name}"?` : `Ligar "${p.name}"?`,
    lines: [
      p.enabled
        ? "Novas assinaturas passam a pagar o preço padrão."
        : "Ela vale nas datas escolhidas.",
    ],
    run: () =>
      save(
        () =>
          api.patch(`/v1/admin/billing/promotions/${p.id}`, {
            enabled: !p.enabled,
          }),
        p.enabled ? "Promoção desligada." : "Promoção ligada.",
      ),
  };
}

/** Confirmação na própria página: alguns navegadores bloqueiam a do sistema. */
async function confirmNow() {
  const run = confirming.value?.run;
  if (run && (await run())) confirming.value = null;
}

watch(confirming, async (now) => {
  if (!now) return;
  await nextTick();
  confirmButton.value?.focus();
});

const lastInstallment = computed(() => data.value?.current.annual.installments.at(-1));

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}
function day(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";
}
function planName(p: string | null) {
  return p === "annual" ? "Anual" : p === "monthly" ? "Mensal" : "—";
}
function situation(i: BillingOverview["items"][number]) {
  if (i.canceled) return i.status === "active" ? "Cancelada, usa até o fim" : "Cancelada";
  if (i.status === "past_due") return "Atrasada, só leitura";
  return i.paid_until && new Date(i.paid_until) < new Date() ? "Atrasada, nos 3 dias extras" : "Vence em breve";
}
const ACTION: Record<string, string> = {
  "billing.settings_changed": "Mudou os preços padrão ou juros",
  "billing.promotion_created": "Criou promoção",
  "billing.promotion_changed": "Mudou promoção",
};
const FIELD: Record<string, string> = {
  monthly_cents: "Mensal",
  annual_cents: "Anual",
  installment_rates: "Juros",
  name: "Nome",
  message: "Mensagem",
  monthly_cycles: "Meses",
  starts_at: "Início",
  ends_at: "Fim",
  enabled: "Ligada",
};
function show(key: string, v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "boolean") return v ? "sim" : "não";
  if (key.endsWith("_cents")) return money(v as number);
  if (key.endsWith("_at")) return fmt(String(v));
  if (typeof v === "object") {
    return Object.entries(v).map(([n, r]) => `${n}x ${moneyInput(Number(r))}%`).join(", ") || "nenhum";
  }
  return String(v);
}
/** Só o que mudou: "Mensal: R$ 64,99 → R$ 69,99". */
function changes(e: AuditEntry): string[] {
  const before = (e.metadata.previous ?? {}) as Record<string, unknown>;
  const after = (e.metadata.new ?? {}) as Record<string, unknown>;
  return Object.keys(after).flatMap((k) => {
    const from = show(k, before[k]);
    const to = show(k, after[k]);
    return from === to ? [] : [`${FIELD[k] ?? k}: ${from} → ${to}`];
  });
}

onMounted(load);
</script>

<template>
  <section class="page">
    <h1>Planos e preços</h1>
    <p class="muted">
      O site mostra e cobra o que está aqui. Quem já assinou mantém o preço contratado.
    </p>

    <p
      v-if="error && !data"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>
    <button
      v-if="error && !data"
      type="button"
      @click="load"
    >
      Tentar de novo
    </button>
    <p v-else-if="!data">
      Carregando…
    </p>

    <template v-if="data">
      <div
        class="card live"
        aria-label="Valendo agora"
      >
        <h2>
          <span class="badge active">Valendo agora</span>
          {{ data.current.promotion ? `Promoção: ${data.current.promotion.name}` : "Preço padrão, sem promoção" }}
        </h2>
        <div class="preview">
          <div class="plan">
            <strong>Mensal</strong>
            <s v-if="data.current.monthly.price_cents < data.current.monthly.regular_cents">{{ money(data.current.monthly.regular_cents) }}</s>
            <span class="price">{{ money(data.current.monthly.price_cents) }}<small>/mês</small></span>
            <small v-if="data.current.promotion?.monthly_cycles">nos primeiros {{ data.current.promotion.monthly_cycles }} meses</small>
          </div>
          <div class="plan">
            <strong>Anual</strong>
            <s v-if="data.current.annual.price_cents < data.current.annual.regular_cents">{{ money(data.current.annual.regular_cents) }}</s>
            <span class="price">{{ money(data.current.annual.price_cents) }}<small>/ano</small></span>
            <small v-if="data.current.annual.savings_cents">economia de {{ money(data.current.annual.savings_cents) }}</small>
            <small v-if="lastInstallment">ou {{ lastInstallment.count }}x de {{ money(lastInstallment.installment_cents) }}</small>
          </div>
        </div>
        <p
          v-if="data.current.promotion"
          class="pill"
        >
          {{ data.current.promotion.message }}
        </p>
        <p
          v-if="data.current.promotion?.ends_at"
          class="muted"
        >
          Termina em {{ fmt(data.current.promotion.ends_at) }}
        </p>
      </div>

      <div class="card">
        <h2>Promoções</h2>
        <p class="muted">
          Só uma vale por vez. A promoção ligada começa e termina sozinha nas datas escolhidas.
        </p>
        <div class="scroll">
          <table>
            <thead>
              <tr><th>Situação</th><th>Nome e mensagem</th><th>Mensal</th><th>Anual</th><th>Período</th><th /></tr>
            </thead>
            <tbody>
              <tr
                v-for="p in data.promotions"
                :key="p.id"
              >
                <td>
                  <span
                    class="badge"
                    :class="p.status"
                  >{{ PROMOTION_LABEL[p.status] }}</span>
                </td>
                <td><strong>{{ p.name }}</strong><br><small>{{ p.message }}</small></td>
                <td>
                  {{ p.monthly_cents === null ? "—" : money(p.monthly_cents) }}
                  <small v-if="p.monthly_cents !== null"><br>{{ p.monthly_cycles ? `${p.monthly_cycles} meses` : "sem fim" }}</small>
                </td>
                <td>{{ p.annual_cents === null ? "—" : money(p.annual_cents) }}</td>
                <td>{{ fmt(p.starts_at) }}<br><small>até {{ p.ends_at ? fmt(p.ends_at) : "desligar" }}</small></td>
                <td class="actions">
                  <button
                    type="button"
                    :disabled="saving"
                    @click="form = promotionForm(p)"
                  >
                    Editar
                  </button>
                  <button
                    v-if="p.status !== 'ended'"
                    type="button"
                    :disabled="saving"
                    @click="toggle(p)"
                  >
                    {{ p.enabled ? "Desligar" : "Ligar" }}
                  </button>
                </td>
              </tr>
              <tr v-if="data.promotions.length === 0">
                <td colspan="6">
                  Nenhuma promoção.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          v-if="!form"
          type="button"
          class="primary"
          @click="form = promotionForm()"
        >
          Nova promoção
        </button>

        <form
          v-else
          class="form"
          @submit.prevent="savePromotion"
        >
          <h3>{{ form.id ? "Editar promoção" : "Nova promoção" }}</h3>
          <label>Nome (só o painel vê)
            <input
              v-model="form.name"
              required
              maxlength="80"
            >
          </label>
          <label>Mensagem que aparece no site ({{ form.message.length }}/120)
            <input
              v-model="form.message"
              required
              maxlength="120"
            >
          </label>
          <div class="row">
            <label>Preço mensal (vazio = padrão)
              <input
                v-model="form.monthly"
                inputmode="decimal"
                placeholder="29,90"
              >
            </label>
            <label>Por quantos meses (vazio = sem fim)
              <input
                v-model="form.cycles"
                type="number"
                min="1"
                max="36"
                :disabled="!form.monthly"
              >
            </label>
            <label>Preço anual (vazio = padrão)
              <input
                v-model="form.annual"
                inputmode="decimal"
                placeholder="499,90"
              >
            </label>
          </div>
          <div class="row">
            <label>Começa em
              <input
                v-model="form.startsAt"
                type="datetime-local"
                required
              >
            </label>
            <label>Termina em (vazio = até desligar)
              <input
                v-model="form.endsAt"
                type="datetime-local"
              >
            </label>
          </div>
          <label class="check">
            <input
              v-model="form.enabled"
              type="checkbox"
            >
            Ligada
          </label>
          <div>
            <small class="muted">Prévia da mensagem:</small>
            <p class="pill">
              {{ form.message || "Sua mensagem aparece aqui" }}
            </p>
          </div>
          <p
            v-if="error"
            class="error"
          >
            {{ error }}
          </p>
          <div class="actions">
            <button
              type="submit"
              class="primary"
              :disabled="saving"
            >
              Salvar promoção
            </button>
            <button
              type="button"
              @click="form = null"
            >
              Voltar
            </button>
          </div>
        </form>
      </div>

      <form
        class="card form"
        @submit.prevent="saveSettings"
      >
        <h2>Preços padrão e parcelamento</h2>
        <div class="row">
          <label>Mensal (R$)
            <input
              v-model="settings.monthly"
              inputmode="decimal"
              required
            >
          </label>
          <label>Anual (R$)
            <input
              v-model="settings.annual"
              inputmode="decimal"
              required
            >
          </label>
        </div>
        <p class="muted">
          Juros do anual no cartão, em % sobre o total. Vazio = não oferece essa parcela. 0 = sem juros.
        </p>
        <div class="rates">
          <label
            v-for="n in COUNTS"
            :key="n"
          >{{ n }}x
            <input
              v-model="settings.rates[n]"
              inputmode="decimal"
              placeholder="—"
            >
          </label>
        </div>
        <div>
          <button
            type="submit"
            class="primary"
            :disabled="saving"
          >
            Salvar preços
          </button>
        </div>
      </form>

      <div class="card">
        <h2>Vencendo em 30 dias ou atrasadas</h2>
        <p
          v-if="overview.length === 0"
          class="muted"
        >
          {{ overviewFailed ? "Não foi possível carregar." : "Nenhuma assinatura." }}
        </p>
        <div
          v-else
          class="scroll"
        >
          <table>
            <thead>
              <tr><th>Negócio</th><th>Plano</th><th>Valor</th><th>Pago até</th><th>Situação</th></tr>
            </thead>
            <tbody>
              <tr
                v-for="i in overview"
                :key="i.id"
              >
                <td>
                  <NuxtLink :to="`/admin/tenants/${i.id}`">{{ i.name }}</NuxtLink><br><small>{{ i.owner_email ?? "—" }}</small>
                </td>
                <td>{{ planName(i.plan) }}</td>
                <td>{{ i.price_cents === null ? "—" : money(i.price_cents) }}</td>
                <td>{{ day(i.paid_until) }}</td>
                <td>{{ situation(i) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Últimas mudanças</h2>
        <p
          v-if="history.length === 0"
          class="muted"
        >
          {{ historyFailed ? "Não foi possível carregar." : "Nenhuma mudança registrada." }}
        </p>
        <ul
          v-else
          class="history"
        >
          <li
            v-for="e in history"
            :key="e.id"
          >
            <strong>{{ ACTION[e.what] ?? e.what }}</strong>
            <small>{{ fmt(e.occurred_at) }} · {{ e.who.name ?? e.who.email ?? "—" }}</small>
            <div
              v-for="c in changes(e)"
              :key="c"
            >
              {{ c }}
            </div>
          </li>
        </ul>
      </div>
    </template>

    <!-- fica sempre à vista, mesmo com a página rolada -->
    <div
      v-if="notice"
      class="ok toast"
      role="status"
    >
      {{ notice }}
      <button
        type="button"
        @click="notice = null"
      >
        OK
      </button>
    </div>
    <div
      v-else-if="error && data && !confirming"
      class="error toast"
      role="alert"
    >
      {{ error }}
      <button
        type="button"
        @click="error = null"
      >
        OK
      </button>
    </div>

    <div
      v-if="confirming"
      class="overlay"
      @click.self="confirming = null"
      @keydown.esc="confirming = null"
    >
      <div
        class="card confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <h2 id="confirm-title">
          {{ confirming.title }}
        </h2>
        <p
          v-for="line in confirming.lines"
          :key="line"
        >
          {{ line }}
        </p>
        <p
          v-if="error"
          class="error"
          role="alert"
        >
          {{ error }}
        </p>
        <div class="actions">
          <button
            ref="confirmButton"
            type="button"
            class="primary"
            :disabled="saving"
            @click="confirmNow"
          >
            Confirmar
          </button>
          <button
            type="button"
            :disabled="saving"
            @click="confirming = null"
          >
            Voltar
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 1rem; max-width: 1000px; }
h1, h2, h3, p { margin: 0; }
h2 { font-size: 1.1rem; display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
.card { border: 1px solid #dbe4ee; border-radius: 12px; padding: 1rem 1.1rem; background: #fff; display: flex; flex-direction: column; gap: .8rem; align-items: stretch; }
.card > button { align-self: flex-start; }
.live { border: 2px solid #15803d; }
.preview, .row { display: flex; gap: 1rem; flex-wrap: wrap; }
.plan { flex: 1; min-width: 180px; border: 1px solid #dbe4ee; border-radius: 10px; padding: .8rem; display: flex; flex-direction: column; }
.plan s { color: #777; }
.price { font-size: 1.5rem; font-weight: 700; }
.price small { font-size: .85rem; font-weight: 400; }
.pill { display: inline-block; align-self: flex-start; background: #ffe1b8; color: #4a3000; border-radius: 999px; padding: .3rem .8rem; font-size: .85rem; }
.badge { border-radius: 999px; padding: .15rem .6rem; font-size: .78rem; font-weight: 600; background: #e5e7eb; color: #374151; white-space: nowrap; }
.badge.active { background: #15803d; color: #fff; }
.badge.scheduled { background: #dbeafe; color: #1e40af; }
.form { display: flex; flex-direction: column; gap: .8rem; }
form.form:not(.card) { border-top: 1px solid #dbe4ee; padding-top: .8rem; }
label { display: flex; flex-direction: column; gap: .25rem; font-size: .88rem; flex: 1; min-width: 170px; }
label.check { flex: 1 1 100%; flex-direction: row; align-items: center; gap: .7rem; padding: .7rem .8rem; border: 1px solid #b8c4d0; border-radius: 8px; font-size: .95rem; cursor: pointer; }
label.check:has(input:checked) { border-color: #136fd0; background: #eef6ff; }
label.check input { flex: none; width: 24px; height: 24px; margin: 0; accent-color: #136fd0; cursor: pointer; }
input { padding: .45rem .55rem; border: 1px solid #b8c4d0; border-radius: 8px; font: inherit; min-width: 0; }
.rates { display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: .6rem; }
.rates label { min-width: 0; }
button { padding: .45rem .9rem; border: 1px solid #b8c4d0; background: #fff; border-radius: 8px; cursor: pointer; font: inherit; font-size: .88rem; }
button:disabled { opacity: .5; cursor: not-allowed; }
.primary { background: #136fd0; border-color: #136fd0; color: #fff; }
.actions { display: flex; gap: .4rem; flex-wrap: wrap; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .5rem; border-bottom: 1px solid #eee; font-size: .87rem; vertical-align: top; }
td.actions { display: table-cell; white-space: nowrap; }
td.actions button + button { margin-left: .4rem; }
.history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .7rem; font-size: .87rem; }
.history small { margin-left: .5rem; }
.muted, small { color: #5b6572; font-size: .87rem; }
.error { padding: .6rem .8rem; border: 1px solid #fca5a5; background: #fef2f2; color: #991b1b; border-radius: 8px; }
.toast { position: fixed; bottom: 1rem; left: 50%; transform: translateX(-50%); z-index: 30; display: flex; gap: .8rem; align-items: center; max-width: calc(100vw - 2rem); box-shadow: 0 6px 24px rgba(0, 0, 0, .2); }
.overlay { position: fixed; inset: 0; z-index: 20; background: rgba(11, 34, 57, .55); display: grid; place-items: center; padding: 1rem; }
.confirm { width: 100%; max-width: 440px; }
.ok { padding: .6rem .8rem; border: 1px solid #86efac; background: #f0fdf4; color: #166534; border-radius: 8px; }
</style>
