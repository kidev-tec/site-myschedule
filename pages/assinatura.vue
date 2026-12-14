<script setup lang="ts">
/**
 * /assinatura — criar a conta, assinar, pagar, cancelar e ver pagamentos.
 * O app das lojas não vende o plano; tudo isso acontece aqui.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  codeFromText,
  contractedPrice,
  dueLabel,
  newPaymentSeen,
  paidMark,
  PAYMENT_LABEL,
  planName,
  situation,
  type Me,
  type Subscription,
} from '~/lib/account'
import { api, ApiError } from '~/lib/api'
import { money } from '~/lib/billing'
import { useCustomerStore } from '~/stores/customer'

definePageMeta({ ssr: false })
useHead({
  title: 'Minha assinatura — AGENVA',
  meta: [{ name: 'robots', content: 'noindex' }],
})

const customer = useCustomerStore()
const ready = ref(false)
const sub = ref<Subscription | null>(null)
const loadError = ref<string | null>(null)
const opened = ref(false)
const confirmCancel = ref(false)
const busy = ref(false)
const message = ref<string | null>(null)
const promoText = ref('')
const promoError = ref<string | null>(null)
/** o que já estava pago quando a cobrança foi aberta */
const before = ref<string | null>(null)

/** preferências de e-mail (SPEC-retenção RF-R7) */
const optIn = ref(false)
const prefBusy = ref(false)
const prefError = ref<string | null>(null)

async function loadPref() {
  try {
    const me = await api.get<Me>('/v1/me')
    optIn.value = me.retention_opt_in
    prefError.value = null
  } catch {
    // prefere não mostrar erro: o resto da página segue funcionando
  }
}

async function setOptIn(v: boolean) {
  prefBusy.value = true
  try {
    await api.patch('/v1/me', { retention_opt_in: v })
    optIn.value = v
    prefError.value = null
  } catch {
    prefError.value = 'Não foi possível salvar sua preferência. Tente de novo.'
    optIn.value = !v
  } finally {
    prefBusy.value = false
  }
}

function onOpened() {
  opened.value = true
  before.value = sub.value ? paidMark(sub.value) : null
}

async function load() {
  if (!customer.isLoggedIn) return
  try {
    sub.value = await api.get<Subscription>('/v1/billing/subscription')
    loadError.value = null
  } catch (e) {
    loadError.value = e instanceof ApiError ? e.message : 'Não conseguimos carregar sua assinatura.'
  }
}

// voltou da aba do pagamento: o pagamento já pode ter caído
const onFocus = () => {
  if (opened.value) load()
}
onMounted(async () => {
  await customer.ensureInit()
  customer.useToken()
  ready.value = true
  await load()
  if (customer.isLoggedIn) await loadPref()
  window.addEventListener('focus', onFocus)
})
onBeforeUnmount(() => window.removeEventListener('focus', onFocus))

watch(() => customer.isLoggedIn, (on) => {
  sub.value = null
  if (on) load()
})

/** mensalidade atrasada: paga a que está aberta, pelo preço contratado */
const openMonthly = computed(() => sub.value?.overdue === true && sub.value.can_cancel)

async function refreshPaid() {
  await load()
  message.value = sub.value && newPaymentSeen(before.value, sub.value)
    ? 'Pagamento confirmado. Sua assinatura está ativa.'
    : 'Ainda não vimos o pagamento. Se já pagou, aguarde um momento e tente de novo.'
}

async function cancel() {
  busy.value = true
  message.value = null
  try {
    await api.post('/v1/billing/cancel', {})
    message.value = 'Assinatura cancelada.'
    confirmCancel.value = false
    await load()
  } catch (e) {
    message.value = e instanceof ApiError ? e.message : 'Não foi possível cancelar agora.'
  } finally {
    busy.value = false
  }
}

function usePromo() {
  const code = codeFromText(promoText.value)
  if (!code) {
    promoError.value = 'Link ou código inválido. Confira e cole de novo.'
    return
  }
  navigateTo(`/promo/${code}`)
}

const cancelText = computed(() => {
  const until = sub.value?.paid_until ? new Date(sub.value.paid_until) : null
  return until && until > new Date()
    ? `A cobrança mensal para. Você usa o AGENVA até ${until.toLocaleDateString('pt-BR')} e seus dados ficam guardados.`
    : 'A cobrança mensal para. Seus dados ficam guardados.'
})
</script>

<template>
  <div>
    <SiteHeader />
    <main
      id="conteudo"
      class="mx-auto max-w-xl px-4 py-12"
    >
      <h1 class="text-center text-2xl font-extrabold text-agenva-navy md:text-3xl">
        Minha assinatura
      </h1>

      <p
        v-if="!ready"
        class="mt-8 text-center text-agenva-navy/70"
        role="status"
      >
        Carregando…
      </p>

      <template v-else-if="!customer.isLoggedIn">
        <p class="mx-auto mt-3 max-w-md text-center text-agenva-navy/75">
          Entre ou crie sua conta para assinar o AGENVA. Depois, use o app com a mesma conta.
        </p>
        <div class="mt-8">
          <AccountAuthForm />
        </div>
      </template>

      <template v-else>
        <p class="mt-2 text-center text-sm text-agenva-navy/70">
          {{ customer.email }} ·
          <NuxtLink
            to="/conta/chamados"
            class="font-semibold text-agenva-blue underline"
          >Meus chamados</NuxtLink> ·
          <button
            type="button"
            class="font-semibold text-agenva-blue underline"
            @click="customer.logout()"
          >
            Sair
          </button>
        </p>

        <p
          v-if="message"
          class="mt-6 rounded-lg bg-agenva-cloud/50 px-4 py-3 text-center text-agenva-navy"
          role="status"
        >
          {{ message }}
        </p>

        <div
          v-if="loadError"
          class="mt-8 text-center"
        >
          <p class="text-agenva-navy/80">
            {{ loadError }}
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
          v-else-if="!sub"
          class="mt-8 text-center text-agenva-navy/70"
          role="status"
        >
          Carregando sua assinatura…
        </p>

        <template v-else>
          <section class="mt-6 rounded-2xl border border-agenva-navy/10 bg-white p-6 shadow-sm">
            <h2 class="text-lg font-bold text-agenva-navy">
              {{ planName(sub.plan) }}
            </h2>
            <p class="mt-1 text-agenva-navy/80">
              {{ situation(sub) }}
            </p>
            <p
              v-if="contractedPrice(sub)"
              class="text-agenva-navy/80"
            >
              {{ contractedPrice(sub) }}
            </p>

            <div
              v-if="openMonthly"
              class="mt-4"
            >
              <AccountCheckoutButton
                :order="{ plan: 'monthly', installments: 1 }"
                label="Pagar mensalidade"
                @opened="onOpened"
              />
            </div>

            <div
              v-if="sub.can_cancel"
              class="mt-4"
            >
              <button
                v-if="!confirmCancel"
                type="button"
                class="text-sm font-semibold text-red-700 underline"
                @click="confirmCancel = true"
              >
                Cancelar assinatura
              </button>
              <div
                v-else
                class="rounded-xl bg-red-50 p-4"
              >
                <p class="font-semibold text-agenva-navy">
                  Cancelar assinatura?
                </p>
                <p class="mt-1 text-sm text-agenva-navy/80">
                  {{ cancelText }}
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="rounded-lg border border-agenva-navy/20 px-4 py-2 font-semibold"
                    :disabled="busy"
                    @click="confirmCancel = false"
                  >
                    Manter
                  </button>
                  <button
                    type="button"
                    class="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
                    :disabled="busy"
                    @click="cancel"
                  >
                    Cancelar assinatura
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div
            v-if="opened"
            class="mt-4 text-center"
          >
            <p class="text-sm text-agenva-navy/75">
              Finalize o pagamento na aba que abriu. Depois, toque abaixo.
            </p>
            <button
              type="button"
              class="mt-2 rounded-lg border border-agenva-blue px-4 py-2 font-semibold text-agenva-blue"
              @click="refreshPaid"
            >
              Já paguei
            </button>
          </div>

          <section
            v-if="sub.can_pay"
            class="mt-8"
          >
            <h2 class="mb-3 text-lg font-bold text-agenva-navy">
              {{ openMonthly ? 'Ou troque para o anual' : sub.plan === 'annual' && sub.status === 'active' ? 'Renovar' : 'Escolha seu plano' }}
            </h2>
            <AccountPlanPicker
              :key="String(openMonthly)"
              :annual-only="openMonthly"
              @opened="onOpened"
            />
          </section>

          <section class="mt-8 rounded-2xl bg-agenva-cloud/40 p-5">
            <h2 class="font-bold text-agenva-navy">
              Tenho um link de promoção
            </h2>
            <form
              class="mt-2 flex flex-col gap-2 sm:flex-row"
              @submit.prevent="usePromo"
            >
              <input
                v-model="promoText"
                type="text"
                aria-label="Link ou código da promoção"
                placeholder="Cole o link ou o código"
                class="w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5"
                @input="promoError = null"
              >
              <button
                type="submit"
                class="shrink-0 rounded-lg bg-agenva-blue px-4 py-2.5 font-semibold text-white"
              >
                Usar
              </button>
            </form>
            <p
              v-if="promoError"
              class="mt-2 text-sm text-red-800"
              role="alert"
            >
              {{ promoError }}
            </p>
          </section>

          <section class="mt-8 rounded-2xl border border-agenva-navy/10 bg-white p-5">
            <h2 class="font-bold text-agenva-navy">
              E-mails
            </h2>
            <label class="mt-2 flex items-start gap-2 text-sm text-agenva-navy/85">
              <input
                v-model="optIn"
                type="checkbox"
                class="mt-0.5 size-4 accent-agenva-blue"
                :disabled="prefBusy"
                @change="setOptIn(optIn)"
              >
              <span>Quero receber e-mails de novidades e lembretes</span>
            </label>
            <p
              v-if="prefError"
              class="mt-2 text-sm text-red-800"
              role="alert"
            >
              {{ prefError }}
            </p>
          </section>

          <section
            v-if="sub.payments.length"
            class="mt-8"
          >
            <h2 class="text-lg font-bold text-agenva-navy">
              Pagamentos
            </h2>
            <ul class="mt-2 divide-y divide-agenva-navy/10">
              <li
                v-for="p in sub.payments"
                :key="p.id"
                class="flex items-center justify-between gap-3 py-3"
              >
                <span>
                  <span class="block font-semibold text-agenva-navy">{{ p.value_cents !== null ? money(p.value_cents) : planName(p.plan) }}</span>
                  <span class="block text-sm text-agenva-navy/70">{{ dueLabel(p.due_date) }}</span>
                </span>
                <span class="text-sm font-semibold">{{ PAYMENT_LABEL[p.status] }}</span>
              </li>
            </ul>
          </section>

          <p class="mt-10 text-center text-sm text-agenva-navy/75">
            Use o app AGENVA com esta mesma conta.
            <NuxtLink
              to="/#baixar"
              class="font-semibold text-agenva-blue underline"
            >Veja como baixar</NuxtLink>.
          </p>
        </template>
      </template>
    </main>
    <SiteFooter />
  </div>
</template>
