<script setup lang="ts">
/** Escolha do plano (mensal ou anual, com parcelas) e ida ao pagamento. */
import { computed, onMounted, ref } from 'vue'
import { annualPayNote, brDay } from '~/lib/account'
import { API_BASE } from '~/lib/api'
import { money } from '~/lib/billing'
import { fetchPlans } from '~/lib/plans'
import type { CurrentPlans } from '~/lib/types-admin'

const props = defineProps<{
  /** quem tem mensalidade em aberto só pode trocar para o anual aqui */
  annualOnly?: boolean
}>()
const emit = defineEmits<{ opened: [] }>()

const plans = ref<CurrentPlans | null>(null)
const failed = ref(false)
const annual = ref(props.annualOnly)
const count = ref(1)

async function load() {
  failed.value = false
  plans.value = await fetchPlans(API_BASE())
  failed.value = plans.value === null
  // a parcela escolhida pode ter saído do painel
  if (!plans.value?.annual.installments.some((i) => i.count === count.value)) count.value = 1
}
onMounted(load)

const chosen = computed(() =>
  annual.value ? plans.value?.annual.installments.find((i) => i.count === count.value) ?? null : null,
)
const order = computed(() => {
  const p = plans.value as CurrentPlans
  return {
    plan: annual.value ? ('annual' as const) : ('monthly' as const),
    installments: annual.value ? count.value : 1,
    expectedCents: chosen.value?.total_cents ?? (annual.value ? p.annual.price_cents : p.monthly.price_cents),
  }
})
const struck = (x: { price_cents: number, regular_cents: number }) =>
  x.price_cents < x.regular_cents ? money(x.regular_cents) : null
</script>

<template>
  <div class="text-left">
    <div
      v-if="failed"
      class="text-center"
    >
      <p class="text-agenva-navy/80">
        Não conseguimos carregar os preços.
      </p>
      <button
        type="button"
        class="mt-2 rounded-lg border border-agenva-blue px-4 py-2 font-semibold text-agenva-blue"
        @click="load"
      >
        Tentar de novo
      </button>
    </div>
    <p
      v-else-if="!plans"
      class="text-center text-agenva-navy/70"
      role="status"
    >
      Carregando preços…
    </p>
    <template v-else>
      <div
        v-if="plans.promotion"
        class="mb-4 text-center"
      >
        <p class="inline-block rounded-full bg-agenva-blue px-4 py-1.5 text-sm font-bold text-white">
          {{ plans.promotion.message }}
        </p>
        <p
          v-if="plans.promotion.ends_at"
          class="mt-1 text-xs text-agenva-navy/70"
        >
          Até {{ brDay(plans.promotion.ends_at) }}
        </p>
      </div>

      <fieldset class="space-y-3">
        <legend class="sr-only">
          Plano
        </legend>
        <label
          v-if="!annualOnly"
          class="flex cursor-pointer gap-3 rounded-xl border-2 p-4"
          :class="!annual ? 'border-agenva-blue bg-agenva-cloud/30' : 'border-agenva-navy/10'"
        >
          <input
            v-model="annual"
            type="radio"
            :value="false"
            class="mt-1 size-5"
          >
          <span>
            <span class="block font-bold text-agenva-navy">Mensal</span>
            <s
              v-if="struck(plans.monthly)"
              class="block text-sm text-agenva-navy/60"
            >{{ struck(plans.monthly) }}</s>
            <span class="block text-2xl font-extrabold text-agenva-navy">{{ money(plans.monthly.price_cents) }}/mês</span>
            <span
              v-if="plans.promotion?.monthly_cycles"
              class="block text-sm text-agenva-navy/75"
            >Por {{ plans.promotion.monthly_cycles }} {{ plans.promotion.monthly_cycles === 1 ? 'mês' : 'meses' }}; depois, {{ money(plans.monthly.regular_cents) }}/mês</span>
            <span class="block text-sm text-agenva-navy/75">Renova todo mês. Cancele quando quiser.</span>
          </span>
        </label>
        <label
          class="flex cursor-pointer gap-3 rounded-xl border-2 p-4"
          :class="annual ? 'border-agenva-blue bg-agenva-cloud/30' : 'border-agenva-navy/10'"
        >
          <input
            v-model="annual"
            type="radio"
            :value="true"
            class="mt-1 size-5"
          >
          <span>
            <span class="block font-bold text-agenva-navy">Anual</span>
            <s
              v-if="struck(plans.annual)"
              class="block text-sm text-agenva-navy/60"
            >{{ struck(plans.annual) }}</s>
            <span class="block text-2xl font-extrabold text-agenva-navy">{{ money(plans.annual.price_cents) }}/ano</span>
            <span
              v-if="plans.annual.savings_cents > 0"
              class="block text-sm font-semibold text-agenva-blue"
            >Economize {{ money(plans.annual.savings_cents) }}</span>
            <span class="block text-sm text-agenva-navy/75">Um pagamento vale 12 meses. Não renova sozinho.</span>
          </span>
        </label>
      </fieldset>

      <template v-if="annual">
        <label
          v-if="plans.annual.installments.length"
          class="mt-4 block text-sm font-semibold text-agenva-navy"
        >
          Como pagar
          <select
            v-model.number="count"
            class="mt-1 w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
          >
            <option :value="1">À vista: {{ money(plans.annual.price_cents) }}</option>
            <option
              v-for="i in plans.annual.installments"
              :key="i.count"
              :value="i.count"
            >
              {{ i.count }}x de {{ money(i.installment_cents) }}
            </option>
          </select>
        </label>
        <p class="mt-2 text-sm text-agenva-navy/75">
          {{ annualPayNote(plans.annual.price_cents, chosen) }}
        </p>
      </template>

      <div class="mt-5">
        <AccountCheckoutButton
          :order="order"
          :label="annual ? 'Assinar plano anual' : 'Assinar plano mensal'"
          @opened="emit('opened')"
          @price-changed="load"
        />
      </div>
    </template>
  </div>
</template>
