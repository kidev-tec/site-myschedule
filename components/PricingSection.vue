<script setup lang="ts">
/**
 * Preços do painel, lidos ao abrir a página. O HTML gerado não traz valor:
 * preço antigo nunca aparece por engano. Sem API, orienta a ver no app.
 */
import { computed, onMounted, ref } from 'vue'
import { site } from '~/data/site'
import { API_BASE } from '~/lib/api'
import { fetchPlans, planCards } from '~/lib/plans'
import type { CurrentPlans } from '~/lib/types-admin'

const plans = ref<CurrentPlans | null>(null)
const failed = ref(false)
const cards = computed(() => (plans.value ? planCards(plans.value) : []))

const apiBase = API_BASE()

onMounted(async () => {
  plans.value = await fetchPlans(apiBase)
  failed.value = plans.value === null
})
</script>

<template>
  <section
    id="precos"
    class="bg-white py-14 md:py-20"
    aria-labelledby="precos-title"
  >
    <div class="mx-auto max-w-3xl px-4 text-center">
      <h2
        id="precos-title"
        class="text-2xl font-extrabold text-agenva-navy md:text-3xl"
      >
        {{ site.pricing.heading }}
      </h2>

      <p class="mt-3 text-sm font-semibold text-agenva-navy/70">
        {{ site.pricing.trial }}
      </p>

      <p
        v-if="plans?.promotion"
        class="mt-4 inline-block rounded-full bg-agenva-blue px-4 py-1.5 text-xs font-bold text-white sm:text-sm"
      >
        {{ plans.promotion.message }}
      </p>

      <div
        v-if="plans"
        class="mt-8 grid gap-4 sm:grid-cols-2"
      >
        <div
          v-for="card in cards"
          :key="card.name"
          class="rounded-2xl border-2 border-agenva-cloud bg-agenva-cloud/40 p-8 shadow-sm"
        >
          <p class="text-sm font-bold uppercase tracking-wide text-agenva-blue">
            {{ card.name }}
          </p>
          <p
            v-if="card.regular"
            class="mt-3 text-agenva-navy/70"
          >
            <span class="sr-only">Preço normal: </span><s>{{ card.regular }}</s>
          </p>
          <p class="mt-1 text-4xl font-extrabold text-agenva-navy">
            {{ card.price }}
            <span class="text-lg font-semibold text-agenva-navy/60">{{ card.period }}</span>
          </p>
          <p
            v-for="note in card.notes"
            :key="note"
            class="mt-2 text-sm leading-relaxed text-agenva-navy/75"
          >
            {{ note }}
          </p>
        </div>
      </div>
      <NuxtLink
        v-if="plans"
        to="/assinatura"
        class="mt-8 inline-block w-full rounded-xl bg-agenva-blue px-8 py-4 text-lg font-bold text-white hover:bg-agenva-navy sm:w-auto"
      >
        {{ site.pricing.cta }}
      </NuxtLink>
      <p
        v-else
        class="mt-8 text-agenva-navy/75"
        role="status"
      >
        {{ failed ? site.pricing.unavailable : site.pricing.loading }}
      </p>
    </div>
  </section>
</template>
