<script setup lang="ts">
/**
 * Banner de conta logada (SPEC-retenção RF-R7): barra fina no topo do site
 * público quando a assinatura pede ação (degustação, incompleta, atrasada,
 * cancelada). Ativa → não renderiza. Se a consulta falhar, fica escondido —
 * o site público nunca quebra por causa da assinatura.
 */
import { computed, onMounted, ref } from 'vue'
import { engagementVisible, situation, type Subscription } from '~/lib/account'
import { api } from '~/lib/api'
import { useCustomerStore } from '~/stores/customer'

const customer = useCustomerStore()
const sub = ref<Subscription | null>(null)
const route = useRoute()

const visible = computed(() =>
  sub.value !== null && engagementVisible(sub.value) && route.path !== '/assinatura',
)

onMounted(async () => {
  await customer.ensureInit()
  if (!customer.isLoggedIn) return
  try {
    sub.value = await api.get<Subscription>('/v1/billing/subscription')
  } catch {
    sub.value = null
  }
})
</script>

<template>
  <div
    v-if="visible"
    class="border-b border-agenva-blue/20 bg-agenva-cloud/60"
    data-testid="engagement-banner"
  >
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-sm text-agenva-navy">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="shrink-0 text-agenva-blue"
        aria-hidden="true"
      ><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
      <span v-if="sub">{{ situation(sub) }}</span>
      <NuxtLink
        to="/assinatura"
        class="font-semibold text-agenva-blue underline"
      >
        Minha assinatura
      </NuxtLink>
      <NuxtLink
        to="/conta/chamados"
        class="text-agenva-navy underline"
      >
        Precisa de ajuda? Fale com a gente
      </NuxtLink>
    </div>
  </div>
</template>
