<script setup lang="ts">
/** /admin/links — links de promoção avulsa, com plano e preço próprios. */
import { onMounted, ref } from "vue";
import { siteUrl } from "~/data/site";
import { api, ApiError } from "~/lib/api";
import { money } from "~/lib/billing";
import { LINK_LABEL, linkBody, linkForm, promoUrl, type LinkForm } from "~/lib/promo-links";
import type { PromoLink } from "~/lib/types-admin";

definePageMeta({ ssr: false, middleware: "admin", layout: "admin" });

const items = ref<PromoLink[] | null>(null);
const form = ref<LinkForm | null>(null);
const toggling = ref<PromoLink | null>(null);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const saving = ref(false);

function fail(e: unknown, fallback: string) {
  notice.value = null;
  error.value = e instanceof ApiError ? e.message : fallback;
}

async function load() {
  try {
    items.value = (await api.get<{ items: PromoLink[] }>("/v1/admin/billing/links")).items;
  } catch (e) {
    fail(e, "Falha ao carregar os links.");
  }
}

async function save(run: () => Promise<unknown>, ok: string) {
  if (saving.value) return false;
  saving.value = true;
  error.value = null;
  notice.value = null;
  try {
    await run();
    notice.value = ok;
    await load();
    return true;
  } catch (e) {
    fail(e, "Não foi possível salvar.");
    return false;
  } finally {
    saving.value = false;
  }
}

async function submit() {
  const f = form.value;
  if (!f) return;
  const out = linkBody(f);
  if (!out.body) {
    fail(null, out.error);
    return;
  }
  const { body } = out;
  const ok = await save(
    () =>
      f.id
        ? api.patch(`/v1/admin/billing/links/${f.id}`, body)
        : api.post("/v1/admin/billing/links", body),
    f.id ? "Link salvo." : "Link criado. Agora é só copiar.",
  );
  if (ok) form.value = null;
}

async function toggle() {
  const l = toggling.value;
  if (!l) return;
  const ok = await save(
    () => api.patch(`/v1/admin/billing/links/${l.id}`, { enabled: !l.enabled }),
    l.enabled ? "Link desligado." : "Link ligado.",
  );
  if (ok) toggling.value = null;
}

const url = (l: PromoLink) => promoUrl(siteUrl, l.code);

async function copy(l: PromoLink) {
  error.value = null;
  try {
    await window.navigator.clipboard.writeText(url(l));
    notice.value = "Link copiado.";
  } catch {
    fail(null, `Não deu para copiar. Selecione e copie: ${url(l)}`);
  }
}

async function share(l: PromoLink) {
  const text = `${l.message}\n${url(l)}`;
  if (typeof window.navigator.share !== "function") {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    return;
  }
  try {
    await window.navigator.share({ text });
  } catch {
    /* a pessoa fechou o compartilhamento */
  }
}

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}
function planText(l: PromoLink) {
  if (l.plan === "annual") return l.allow_installments
      ? `Anual, até ${l.max_installments ?? 12}x ${l.interest_free ? "sem juros" : "com os juros da tabela"}`
      : "Anual, só à vista";
  return `Mensal, ${l.monthly_cycles ? `por ${l.monthly_cycles} ${l.monthly_cycles === 1 ? "mês" : "meses"}` : "sem fim"}`;
}

onMounted(load);
</script>

<template>
  <section class="page">
    <h1>Links de promoção</h1>
    <p class="muted">
      Cada link tem um plano e um preço só dele. Quem abre o link vê essa oferta no site e assina por lá.
    </p>

    <p
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-else-if="notice"
      class="ok"
      role="status"
    >
      {{ notice }}
    </p>

    <div>
      <button
        v-if="!form"
        type="button"
        class="primary"
        @click="form = linkForm()"
      >
        Novo link
      </button>
    </div>

    <form
      v-if="form"
      class="card"
      @submit.prevent="submit"
    >
      <h2>{{ form.id ? "Editar link" : "Novo link" }}</h2>
      <label>Nome (só o painel vê)
        <input
          v-model="form.name"
          required
          maxlength="80"
        >
      </label>
      <label>Mensagem para a pessoa ({{ form.message.length }}/120)
        <input
          v-model="form.message"
          required
          maxlength="120"
        >
      </label>
      <div class="row">
        <label>Plano
          <select v-model="form.plan">
            <option value="monthly">Mensal</option>
            <option value="annual">Anual</option>
          </select>
        </label>
        <label>Preço (R$)
          <input
            v-model="form.price"
            inputmode="decimal"
            placeholder="29,90"
            required
          >
        </label>
        <label v-if="form.plan === 'monthly'">Por quantos meses (vazio = sem fim)
          <input
            v-model="form.cycles"
            type="number"
            min="1"
            max="36"
          >
        </label>
        <label
          v-else
          class="check"
        >
          <input
            v-model="form.installments"
            type="checkbox"
          >
          <span><strong>Pode parcelar no cartão</strong><br><small>Desmarcado: só à vista</small></span>
        </label>
      </div>
      <div
        v-if="form.plan === 'annual' && form.installments"
        class="row"
      >
        <label>Parcelar até
          <select v-model="form.maxInstallments">
            <option
              v-for="n in 11"
              :key="n"
              :value="String(n + 1)"
            >{{ n + 1 }}x</option>
          </select>
        </label>
        <label>Juros
          <select v-model="form.interestFree">
            <option :value="false">Usar a tabela de Planos e preços</option>
            <option :value="true">Sem juros (as taxas do cartão ficam por sua conta)</option>
          </select>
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
        <label>Limite de assinaturas pagas (vazio = sem limite)
          <input
            v-model="form.max"
            type="number"
            min="1"
          >
        </label>
      </div>
      <label>Só para estes e-mails (um por linha; vazio = qualquer pessoa com o link)
        <textarea
          v-model="form.emails"
          rows="3"
        />
      </label>
      <label class="check">
        <input
          v-model="form.enabled"
          type="checkbox"
        >
        Ligado
      </label>
      <p class="muted">
        Quem já assinou mantém o preço, mesmo que você mude ou desligue o link.
      </p>
      <div class="actions">
        <button
          type="submit"
          class="primary"
          :disabled="saving"
        >
          {{ form.id ? "Salvar link" : "Criar link" }}
        </button>
        <button
          type="button"
          @click="form = null"
        >
          Voltar
        </button>
      </div>
    </form>

    <p v-if="!items && !error">
      Carregando…
    </p>
    <p
      v-else-if="items && items.length === 0"
      class="muted"
    >
      Nenhum link criado.
    </p>

    <article
      v-for="l in items ?? []"
      :key="l.id"
      class="card"
    >
      <h2>
        <span
          class="badge"
          :class="l.status"
        >{{ LINK_LABEL[l.status] }}</span>
        {{ l.name }}
      </h2>
      <p>
        <strong>{{ money(l.price_cents) }}</strong> · {{ planText(l) }}
      </p>
      <p class="pill">
        {{ l.message }}
      </p>
      <p><code>{{ url(l) }}</code></p>
      <p class="muted">
        De {{ fmt(l.starts_at) }} até {{ l.ends_at ? fmt(l.ends_at) : "desligar" }} ·
        {{ l.emails.length ? `${l.emails.length} e-mail(s) autorizado(s)` : "qualquer pessoa com o link" }}
      </p>
      <p>
        Abriram o link: <strong>{{ l.opened }}</strong> ·
        Foram pagar: <strong>{{ l.checkout }}</strong> ·
        Pagaram: <strong>{{ l.paid }}{{ l.max_paid ? ` de ${l.max_paid}` : "" }}</strong>
      </p>
      <div class="actions">
        <button
          type="button"
          class="primary"
          @click="copy(l)"
        >
          Copiar link
        </button>
        <button
          type="button"
          @click="share(l)"
        >
          Compartilhar
        </button>
        <button
          type="button"
          @click="form = linkForm(l)"
        >
          Editar
        </button>
        <button
          v-if="toggling?.id !== l.id"
          type="button"
          @click="toggling = l"
        >
          {{ l.enabled ? "Desligar" : "Ligar" }}
        </button>
        <template v-else>
          <span>{{ l.enabled ? "Desligar este link? Ninguém novo poderá usar." : "Ligar este link?" }}</span>
          <button
            type="button"
            class="primary"
            :disabled="saving"
            @click="toggle"
          >
            Confirmar
          </button>
          <button
            type="button"
            @click="toggling = null"
          >
            Voltar
          </button>
        </template>
      </div>
    </article>
  </section>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 1rem; max-width: 900px; }
h1, h2, p { margin: 0; }
h2 { font-size: 1.1rem; display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
.card { border: 1px solid #dbe4ee; border-radius: 12px; padding: 1rem 1.1rem; background: #fff; display: flex; flex-direction: column; gap: .7rem; }
.row, .actions { display: flex; gap: .6rem; flex-wrap: wrap; align-items: center; }
.row { align-items: flex-end; }
label { display: flex; flex-direction: column; gap: .25rem; font-size: .88rem; flex: 1; min-width: 170px; }
label.check { flex: 1 1 100%; flex-direction: row; align-items: center; gap: .7rem; padding: .7rem .8rem; border: 1px solid #b8c4d0; border-radius: 8px; font-size: .95rem; cursor: pointer; }
label.check:has(input:checked) { border-color: #136fd0; background: #eef6ff; }
label.check input { flex: none; width: 24px; height: 24px; margin: 0; accent-color: #136fd0; cursor: pointer; }
input, select, textarea { padding: .45rem .55rem; border: 1px solid #b8c4d0; border-radius: 8px; font: inherit; min-width: 0; }
button { padding: .45rem .9rem; border: 1px solid #b8c4d0; background: #fff; border-radius: 8px; cursor: pointer; font: inherit; font-size: .88rem; }
button:disabled { opacity: .5; cursor: not-allowed; }
.primary { background: #136fd0; border-color: #136fd0; color: #fff; }
.pill { align-self: flex-start; background: #ffe1b8; color: #4a3000; border-radius: 999px; padding: .3rem .8rem; font-size: .85rem; }
.badge { border-radius: 999px; padding: .15rem .6rem; font-size: .78rem; background: #e5e7eb; color: #374151; }
.badge.active { background: #15803d; color: #fff; }
.badge.scheduled { background: #dbeafe; color: #1e40af; }
code { word-break: break-all; }
.muted { color: #5b6572; font-size: .87rem; }
.error { padding: .6rem .8rem; border: 1px solid #fca5a5; background: #fef2f2; color: #991b1b; border-radius: 8px; position: sticky; top: .5rem; z-index: 5; }
.ok { padding: .6rem .8rem; border: 1px solid #86efac; background: #f0fdf4; color: #166534; border-radius: 8px; position: sticky; top: .5rem; z-index: 5; }
</style>
