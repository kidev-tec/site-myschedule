<script setup lang="ts">
import { onMounted, ref } from "vue";
import { api, ApiError } from "~/lib/api";
import type { ProfessionalLinksPage } from "~/lib/types-admin";
import PaginationControl from "~/components/admin/PaginationControl.vue";

definePageMeta({ ssr: false, middleware: "admin", layout: "admin" });

const page = ref(1);
const pageSize = 25;
const status = ref("");
const data = ref<ProfessionalLinksPage | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const params = new URLSearchParams({
      page: String(page.value),
      page_size: String(pageSize),
    });
    if (status.value) params.set("status", status.value);
    data.value = await api.get<ProfessionalLinksPage>(
      `/v1/admin/professional-links?${params}`,
    );
  } catch (e) {
    error.value =
      e instanceof ApiError ? e.message : "Falha ao carregar vínculos.";
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";
}

const statusColor: Record<string, string> = {
  active: "ok",
  pending: "warn",
  rejected: "bad",
  ended: "bad",
};
</script>

<template>
  <section>
    <h1>Profissionais</h1>
    <p class="sub">
      Vínculos de profissionais com estabelecimentos (agregadores).
    </p>
    <div class="filters">
      <select
        v-model="status"
        @change="page = 1; load()"
      >
        <option value="">
          Todos os status
        </option>
        <option value="pending">
          Pendentes
        </option>
        <option value="active">
          Ativos
        </option>
        <option value="ended">
          Encerrados
        </option>
      </select>
    </div>

    <div
      v-if="loading"
      class="skeleton"
      aria-busy="true"
    >
      <div
        v-for="i in 5"
        :key="i"
        class="sk-row"
      />
    </div>
    <p
      v-else-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-else-if="data && data.items.length === 0"
      class="empty"
    >
      Nenhum vínculo encontrado.
    </p>
    <table v-else-if="data">
      <thead>
        <tr>
          <th>Profissional</th><th>E-mail</th><th>Estabelecimento</th><th>Status</th><th>Desde</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="l in data.items"
          :key="l.id"
        >
          <td>{{ l.professional_name }}</td>
          <td>{{ l.professional_email }}</td>
          <td>{{ l.business_name }}</td>
          <td>
            <span
              class="badge"
              :class="statusColor[l.status] ?? ''"
            >{{ l.status }}</span>
          </td>
          <td>{{ fmt(l.created_at) }}</td>
        </tr>
      </tbody>
    </table>
    <PaginationControl
      v-if="data"
      :page="data.page"
      :page-size="data.page_size"
      :total="data.total"
      @change="(p) => { page = p; load(); }"
    />
  </section>
</template>

<style scoped>
h1 { font-family: "Marcellus", serif; font-size: 1.6rem; margin: 0 0 .2rem; }
.sub { margin: 0 0 1.2rem; color: #5b6b7c; font-size: .92rem; }
.filters { display: flex; gap: .75rem; margin-bottom: 1rem; }
select { padding: .5rem .7rem; border: 1.5px solid #d3dfea; border-radius: 10px; font: inherit; }
select:focus { border-color: #136fd0; outline: none; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .6rem .5rem; border-bottom: 1px solid #e8eef5; font-size: .9rem; }
tbody tr { transition: background .15s; }
tbody tr:hover { background: #f2f7fc; }
.badge {
  display: inline-block; padding: .15rem .6rem; border-radius: 999px;
  background: #e3eefb; color: #136fd0; font-size: .78rem; font-weight: 600;
}
.badge.ok { background: #e3f7e9; color: #178a4c; }
.badge.warn { background: #fdf3d7; color: #a07300; }
.badge.bad { background: #fde7e7; color: #b3261e; }
.error { color: #b00020; }
.empty { color: #5b6b7c; }
.skeleton .sk-row {
  height: 2.4rem; border-radius: 8px; margin-bottom: .6rem;
  background: linear-gradient(90deg, #edf2f7 25%, #f7fafc 50%, #edf2f7 75%);
  background-size: 200% 100%; animation: shimmer 1.2s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }
@media (max-width: 767px) {
  table, thead, tbody, tr, td { display: block; }
  thead { display: none; }
  tr { border: 1px solid #e8eef5; border-radius: 10px; margin-bottom: .6rem; padding: .4rem; }
  td { border: none; }
}
</style>
