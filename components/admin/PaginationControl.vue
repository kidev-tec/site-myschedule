<script setup lang="ts">
defineProps<{ page: number; pageSize: number; total: number }>();
const emit = defineEmits<{ change: [page: number] }>();
</script>

<template>
  <div class="pager">
    <button
      type="button"
      :disabled="page <= 1"
      @click="emit('change', page - 1)"
    >
      <svg
        class="icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
      <span>Anterior</span>
    </button>
    <span class="info">
      Página {{ page }} · {{ total }} registros
    </span>
    <button
      type="button"
      :disabled="page * pageSize >= total"
      @click="emit('change', page + 1)"
    >
      <span>Próxima</span>
      <svg
        class="icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.pager { display: flex; gap: 1rem; align-items: center; margin-top: 1rem; }
button {
  display: inline-flex; align-items: center; gap: .35rem;
  padding: .35rem .8rem; border: 1px solid #ccc; background: #fff;
  border-radius: 6px; cursor: pointer; font: inherit; font-size: .88rem;
}
button:hover:not(:disabled) { border-color: #136fd0; color: #136fd0; }
button:disabled { opacity: .45; cursor: default; }
.icon { width: 15px; height: 15px; }
.info { color: #5b6b7c; font-size: .85rem; }
</style>
