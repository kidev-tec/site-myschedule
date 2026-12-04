<script setup lang="ts">
/**
 * Topo das páginas de privacidade e termos: só a marca, sem links.
 * O app abre essas páginas; as lojas (Apple/Google) não aceitam que daqui
 * se chegue à página de assinatura.
 */
import { site } from '~/data/site'
</script>

<template>
  <header class="border-b border-agenva-navy/10 bg-white">
    <div class="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
      <img
        src="/brand/agenva-logo.svg"
        alt=""
        width="36"
        height="36"
        class="size-9 shrink-0"
      >
      <span class="text-lg font-extrabold tracking-tight">{{ site.brand.name }}</span>
    </div>
  </header>
</template>
