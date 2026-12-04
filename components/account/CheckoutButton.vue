<script setup lang="ts">
/**
 * CPF + "Ir para o pagamento": cria a cobrança (POST /v1/billing/checkout) e
 * abre a página de pagamento do Asaas numa aba nova. O Asaas não aceita
 * cobrança sem CPF de quem paga.
 */
import { ref } from 'vue'
import { checkoutBody, cleanCpf, type Order } from '~/lib/account'
import { api, ApiError } from '~/lib/api'

const props = defineProps<{ order: Order, label: string }>()
const emit = defineEmits<{ opened: [], priceChanged: [] }>()

const cpf = ref('')
const busy = ref(false)
const error = ref<string | null>(null)
/** a aba não abriu sozinha (bloqueador de janelas): mostra o link */
const invoiceUrl = ref<string | null>(null)

async function pay() {
  error.value = null
  invoiceUrl.value = null
  const digits = cleanCpf(cpf.value)
  if (!digits) {
    error.value = 'O CPF precisa ter 11 números.'
    return
  }
  // abre a aba já no clique: depois da espera o navegador bloquearia
  const tab = window.open('', '_blank')
  busy.value = true
  try {
    const res = await api.post<{ invoiceUrl?: string }>(
      '/v1/billing/checkout',
      checkoutBody(digits, props.order),
    )
    if (!res.invoiceUrl) throw new Error('sem link')
    if (tab) {
      tab.location.href = res.invoiceUrl
    } else {
      invoiceUrl.value = res.invoiceUrl
    }
    emit('opened')
  } catch (e) {
    tab?.close()
    if (e instanceof ApiError) {
      error.value = e.message
      if (e.code === 'price_changed') emit('priceChanged')
    } else {
      error.value = 'Não foi possível gerar o pagamento. Tente novamente.'
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form
    class="space-y-3 text-left"
    @submit.prevent="pay"
  >
    <label class="block text-sm font-semibold text-agenva-navy">
      CPF de quem paga
      <input
        v-model="cpf"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="000.000.000-00"
        maxlength="14"
        class="mt-1 w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
      >
    </label>
    <p
      v-if="error"
      class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
      role="alert"
    >
      {{ error }}
    </p>
    <button
      type="submit"
      class="w-full rounded-xl bg-agenva-blue px-4 py-3 text-base font-bold text-white hover:bg-agenva-navy disabled:opacity-60"
      :disabled="busy"
    >
      {{ busy ? 'Gerando pagamento…' : label }}
    </button>
    <p
      v-if="invoiceUrl"
      class="text-center text-sm"
      role="status"
    >
      <a
        :href="invoiceUrl"
        target="_blank"
        rel="noopener"
        class="font-semibold text-agenva-blue underline"
      >Abrir a página de pagamento</a>
    </p>
  </form>
</template>
