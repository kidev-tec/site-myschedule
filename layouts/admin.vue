<script setup lang="ts">
/**
 * Layout admin — envolve páginas /admin/* (login e painel) em fullscreen real.
 * Painel logado: menu lateral AdminNav (SPEC-admin-mvp2 RF-05/06) que se
 * oculta no /admin/login.
 */
useHead({
  meta: [{ name: "robots", content: "noindex" }],
});
</script>

<template>
  <div class="admin-root">
    <AdminNav />
    <div
      class="admin-main"
      :class="{ padded: $route.path !== '/admin/login' }"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.admin-root {
  min-height: 100svh;
  width: 100%;
  display: flex;
}
.admin-main {
  flex: 1;
  min-width: 0;
}
.admin-main.padded {
  padding: 1.5rem clamp(1rem, 3vw, 2.5rem);
}
@media (max-width: 767px) {
  .admin-root { flex-direction: column; }
}
</style>
