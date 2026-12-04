<script setup lang="ts">
/**
 * /promo/CODIGO — link de promoção avulsa. A pessoa entra (ou cria a conta)
 * e assina aqui mesmo, com o plano e o preço do link. Quem confere se o
 * link vale para a conta é a API.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { annualPayNote, brDay, newPaymentSeen, paidMark, type PromoOffer, type Subscription } from '~/lib/account'
import { api, ApiError } from '~/lib/api'
import { money } from '~/lib/billing'
import { site } from '~/data/site'
import { promoCode } from '~/lib/promo-links'
import { useCustomerStore } from '~/stores/customer'

definePageMeta({ ssr: false })
useHead({
  title: 'Promoção AGENVA',
  meta: [{ name: 'robots', content: 'noindex' }],
})

const route = useRoute()
const code = promoCode(route.params.code)
const customer = useCustomerStore()
const ready = ref(false)
const offer = ref<PromoOffer | null>(null)
const error = ref<string | null>(null)
const count = ref(1)
const opened = ref(false)
const paid = ref(false)
const message = ref<string | null>(null)
/** o que já estava pago quando a cobrança foi aberta */
const before = ref<string | null>(null)

async function load() {
  if (!code || !customer.isLoggedIn) return
  error.value = null
  try {
    // retrato do que já estava pago, antes de qualquer cobrança nova
    before.value = paidMark(await api.get<Subscription>('/v1/billing/subscription'))
    offer.value = await api.get<PromoOffer>(`/v1/billing/promo-links/${code}`)
    if (!offer.value.installments.some((i) => i.count === count.value)) count.value = 1
  } catch (e) {
    offer.value = null
    error.value = e instanceof ApiError ? e.message : 'Não conseguimos abrir a promoção.'
  }
}

function onOpened() {
  opened.value = true
}

async function checkPaid(silent = false) {
  try {
    const s = await api.get<Subscription>('/v1/billing/subscription')
    if (newPaymentSeen(before.value, s)) {
      paid.value = true
      return
    }
    if (!silent) message.value = 'Ainda não vimos o pagamento. Se já pagou, aguarde um momento e tente de novo.'
  } catch (e) {
    if (!silent) message.value = e instanceof ApiError ? e.message : 'Tente de novo em instantes.'
  }
}

const onFocus = () => {
  if (opened.value && !paid.value) checkPaid(true)
}
onMounted(async () => {
  await customer.ensureInit()
  customer.useToken()
  ready.value = true
  await load()
  window.addEventListener('focus', onFocus)
})
onBeforeUnmount(() => window.removeEventListener('focus', onFocus))
watch(() => customer.isLoggedIn, (on) => {
  offer.value = null
  if (on) load()
})

const chosen = computed(() => offer.value?.installments.find((i) => i.count === count.value) ?? null)
const order = computed(() => ({
  plan: offer.value!.plan,
  installments: count.value,
  expectedCents: chosen.value?.total_cents ?? offer.value!.price_cents,
  promoCode: offer.value!.code,
}))
</script>

<template>
  <div>
    <SiteHeader />
    <main
      id="conteudo"
      class="mx-auto max-w-xl px-4 py-12 text-center"
    >
      <template v-if="!code">
        <h1 class="text-2xl font-extrabold text-agenva-navy">
          Link de promoção inválido
        </h1>
        <p class="mt-3 text-agenva-navy/75">
          Confira se o link está completo ou peça um novo.
        </p>
      </template>

      <template v-else>
        <h1 class="text-2xl font-extrabold text-agenva-navy md:text-3xl">
          Você recebeu uma promoção
        </h1>

        <p
          v-if="!ready"
          class="mt-8 text-agenva-navy/70"
          role="status"
        >
          Carregando…
        </p>

        <template v-else-if="!customer.isLoggedIn">
          <p class="mx-auto mt-3 max-w-md text-agenva-navy/75">
            Entre ou crie sua conta para ver o plano e o preço da promoção.
          </p>
          <div class="mt-8">
            <AccountAuthForm />
          </div>
        </template>

        <template v-else-if="paid">
          <div class="mt-8 rounded-2xl bg-green-50 p-6">
            <p class="text-lg font-bold text-agenva-navy">
              Pagamento confirmado!
            </p>
            <p class="mt-2 text-agenva-navy/80">
              Sua assinatura está ativa. Use o app AGENVA com a conta {{ customer.email }}.
            </p>
          </div>
          <p class="mt-6 text-sm">
            <NuxtLink
              to="/assinatura"
              class="font-semibold text-agenva-blue underline"
            >Ver minha assinatura</NuxtLink>
            ·
            <NuxtLink
              to="/#baixar"
              class="font-semibold text-agenva-blue underline"
            >Baixar o app</NuxtLink>
          </p>
        </template>

        <div
          v-else-if="error"
          class="mt-8"
        >
          <p class="text-agenva-navy/80">
            {{ error }}
          </p>
          <p class="mt-4 text-sm">
            <button
              type="button"
              class="font-semibold text-agenva-blue underline"
              @click="load"
            >
              Tentar de novo
            </button>
            ·
            <NuxtLink
              to="/assinatura"
              class="font-semibold text-agenva-blue underline"
            >Ver os planos</NuxtLink>
          </p>
        </div>

        <p
          v-else-if="!offer"
          class="mt-8 text-agenva-navy/70"
          role="status"
        >
          Carregando a promoção…
        </p>

        <template v-else>
          <p class="mt-4 inline-block rounded-full bg-agenva-blue px-4 py-1.5 text-sm font-bold text-white">
            {{ offer.message }}
          </p>
          <div class="mt-6 rounded-2xl border border-agenva-navy/10 bg-white p-6 shadow-sm">
            <p class="text-lg font-bold text-agenva-navy">
              {{ offer.plan === 'annual' ? 'Plano anual' : 'Plano mensal' }}
            </p>
            <s
              v-if="offer.price_cents < offer.regular_cents"
              class="block text-agenva-navy/60"
            >{{ money(offer.regular_cents) }}</s>
            <p class="text-4xl font-extrabold text-agenva-navy">
              {{ money(offer.price_cents) }}<span class="text-lg font-semibold text-agenva-navy/60">{{ offer.plan === 'annual' ? '/ano' : '/mês' }}</span>
            </p>
            <p class="mt-2 text-sm text-agenva-navy/75">
              <template v-if="offer.plan === 'annual'">
                Um pagamento vale 12 meses. Não renova sozinho.
              </template>
              <template v-else>
                <template v-if="offer.monthly_cycles">
                  Por {{ offer.monthly_cycles }} {{ offer.monthly_cycles === 1 ? 'mês' : 'meses' }}; depois, {{ money(offer.regular_cents) }}/mês.
                </template>
                Renova todo mês. Cancele quando quiser.
              </template>
            </p>
            <p
              v-if="offer.ends_at"
              class="mt-1 text-xs text-agenva-navy/70"
            >
              Promoção até {{ brDay(offer.ends_at) }}
            </p>

            <div class="mt-5 text-left">
              <label
                v-if="offer.installments.length"
                class="block text-sm font-semibold text-agenva-navy"
              >
                Como pagar
                <select
                  v-model.number="count"
                  class="mt-1 w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
                >
                  <option :value="1">À vista: {{ money(offer.price_cents) }}</option>
                  <option
                    v-for="i in offer.installments"
                    :key="i.count"
                    :value="i.count"
                  >
                    {{ i.count }}x de {{ money(i.installment_cents) }}
                  </option>
                </select>
              </label>
              <p
                v-if="offer.plan === 'annual'"
                class="mt-2 text-sm text-agenva-navy/75"
              >
                {{ annualPayNote(offer.price_cents, chosen) }}
              </p>
              <div class="mt-4">
                <AccountCheckoutButton
                  :order="order"
                  label="Assinar com esta promoção"
                  @opened="onOpened"
                  @price-changed="load"
                />
              </div>
            </div>
          </div>

          <div
            v-if="opened"
            class="mt-4"
          >
            <p class="text-sm text-agenva-navy/75">
              Finalize o pagamento na aba que abriu. Depois, toque abaixo.
            </p>
            <button
              type="button"
              class="mt-2 rounded-lg border border-agenva-blue px-4 py-2 font-semibold text-agenva-blue"
              @click="checkPaid()"
            >
              Já paguei
            </button>
            <p
              v-if="message"
              class="mt-2 text-sm text-agenva-navy/80"
              role="status"
            >
              {{ message }}
            </p>
          </div>
        </template>

        <p class="mt-8 text-sm text-agenva-navy/75">
          Dúvidas?
          <a
            :href="site.contact.whatsappUrl"
            class="font-semibold text-agenva-blue underline"
            rel="noopener"
          >Fale no WhatsApp</a>.
        </p>
      </template>
    </main>
    <SiteFooter />
  </div>
</template>
