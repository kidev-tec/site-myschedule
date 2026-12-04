<script setup lang="ts">
/**
 * Topo das páginas de privacidade e termos: só a marca, sem links.
 * O app abre essas páginas; as lojas (Apple/Google) não aceitam que daqui
 * se chegue à página de assinatura.
 *
 * Botão "Voltar" só para quem chegou clicando no próprio site: o Vue Router
 * guarda em history.state.back a página anterior do site. Quem abre o
 * endereço direto (como o app) não tem essa página e não vê o botão.
 */
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { site } from '~/data/site'

const router = useRouter()
const cameFromSite = ref(false)

onMounted(() => {
  cameFromSite.value = Boolean(window.history.state?.back)
})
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
      <button
        v-if="cameFromSite"
        type="button"
        class="ml-auto rounded-lg border border-agenva-navy/15 px-3 py-2 text-sm font-semibold text-agenva-blue hover:bg-agenva-navy/5"
        @click="router.back()"
      >
        ← Voltar
      </button>
    </div>
  </header>
</template>
