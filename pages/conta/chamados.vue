<script setup lang="ts">
/**
 * /conta/chamados — "Meus chamados" do assinante (SPEC-tickets-mvp RF-02).
 * Monta sobre a sessão do cliente do PR #35 (stores/customer).
 * API: GET/POST /v1/tickets, GET /v1/tickets/:id, POST /v1/tickets/:id/messages.
 */
import { onMounted, ref } from 'vue'
import { api, ApiError } from '~/lib/api'
import { bodyError, subjectError, replyNote, resolvedHint, type MyTicket, type MyTicketDetail, type MyTicketsPage } from '~/lib/tickets'
import { useCustomerStore } from '~/stores/customer'

definePageMeta({ ssr: false })
useHead({
  title: 'Meus chamados — AGENVA',
  meta: [{ name: 'robots', content: 'noindex' }],
})

const customer = useCustomerStore()
const ready = ref(false)
const tickets = ref<MyTicket[] | null>(null)
const listError = ref<string | null>(null)

const showForm = ref(false)
const subject = ref('')
const body = ref('')
const creating = ref(false)
const formError = ref<string | null>(null)

const detail = ref<MyTicketDetail | null>(null)
const detailLoading = ref(false)
const reply = ref('')
const sending = ref(false)
const actionError = ref<string | null>(null)

const note = () => (detail.value ? replyNote(detail.value.status) : null)
const hint = () => (detail.value ? resolvedHint(detail.value.status) : null)

async function load() {
  if (!customer.isLoggedIn) return
  try {
    const page = await api.get<MyTicketsPage>('/v1/tickets')
    tickets.value = page.items
    listError.value = null
  } catch (e) {
    listError.value = e instanceof ApiError ? e.message : 'Não conseguimos carregar seus chamados.'
  }
}

onMounted(async () => {
  await customer.ensureInit()
  customer.useToken()
  ready.value = true
  await load()
})

async function create() {
  if (creating.value) return
  formError.value = subjectError(subject.value) ?? bodyError(body.value)
  if (formError.value) return
  creating.value = true
  try {
    const created = await api.post<MyTicketDetail>('/v1/tickets', {
      subject: subject.value.trim(),
      body: body.value.trim(),
    })
    subject.value = ''
    body.value = ''
    showForm.value = false
    await load()
    open(created)
  } catch (e) {
    formError.value = e instanceof ApiError ? e.message : 'Não foi possível criar o chamado.'
  } finally {
    creating.value = false
  }
}

/** Chamado escolhido por último: resposta atrasada de outro é descartada. */
let selectedId: string | null = null

async function fetchDetail(id: string) {
  const found = await api.get<MyTicketDetail>(`/v1/tickets/${id}`)
  if (selectedId === id) detail.value = found
}

async function open(t: MyTicket) {
  selectedId = t.id
  detail.value = null
  actionError.value = null
  reply.value = ''
  detailLoading.value = true
  try {
    await fetchDetail(t.id)
  } catch (e) {
    if (selectedId === t.id) {
      actionError.value = e instanceof ApiError ? e.message : 'Falha ao abrir chamado.'
    }
  } finally {
    if (selectedId === t.id) detailLoading.value = false
  }
}

function closeDetail() {
  selectedId = null
  detail.value = null
  detailLoading.value = false
  actionError.value = null
}

async function sendReply() {
  if (!detail.value || bodyError(reply.value) || sending.value) return
  const id = detail.value.id
  sending.value = true
  actionError.value = null
  try {
    await api.post(`/v1/tickets/${id}/messages`, { body: reply.value.trim() })
    if (selectedId === id) {
      reply.value = ''
      await fetchDetail(id)
    }
    void load()
  } catch (e) {
    if (selectedId === id) {
      actionError.value = e instanceof ApiError ? e.message : 'Falha ao enviar resposta.'
    }
  } finally {
    sending.value = false
  }
}

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString('pt-BR') : '—'
}
</script>

<template>
  <div>
    <SiteHeader />
    <main
      id="conteudo"
      class="mx-auto max-w-xl px-4 py-12"
    >
      <h1 class="text-center text-2xl font-extrabold text-agenva-navy md:text-3xl">
        Meus chamados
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
          Entre com a sua conta do AGENVA para ver e abrir chamados.
        </p>
        <div class="mt-8">
          <AccountAuthForm />
        </div>
      </template>

      <template v-else>
        <div class="mt-4 flex items-center justify-between gap-3">
          <NuxtLink
            to="/assinatura"
            class="inline-flex items-center gap-1 text-sm font-semibold text-agenva-blue"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            ><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
            Minha assinatura
          </NuxtLink>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-agenva-blue px-4 py-2 font-semibold text-white disabled:opacity-60"
            :disabled="creating"
            @click="showForm = !showForm"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            ><path d="M5 12h14" /><path d="M12 5v14" /></svg>
            Novo chamado
          </button>
        </div>

        <form
          v-if="showForm"
          class="mt-4 flex flex-col gap-2 rounded-2xl border border-agenva-navy/10 bg-white p-5 shadow-sm"
          @submit.prevent="create"
        >
          <label
            for="assunto"
            class="text-sm font-semibold text-agenva-navy"
          >Assunto</label>
          <input
            id="assunto"
            v-model="subject"
            type="text"
            maxlength="140"
            class="rounded-lg border border-agenva-navy/20 px-3 py-2.5"
            @input="formError = null"
          >
          <label
            for="mensagem"
            class="text-sm font-semibold text-agenva-navy"
          >Mensagem</label>
          <textarea
            id="mensagem"
            v-model="body"
            rows="4"
            class="rounded-lg border border-agenva-navy/20 px-3 py-2.5"
            @input="formError = null"
          />
          <button
            type="submit"
            class="rounded-lg bg-agenva-blue px-4 py-2.5 font-semibold text-white disabled:opacity-60"
            :disabled="creating"
          >
            Enviar chamado
          </button>
          <p
            v-if="formError"
            class="text-sm text-red-800"
            role="alert"
          >
            {{ formError }}
          </p>
        </form>

        <div
          v-if="listError"
          class="mt-8 text-center"
        >
          <p class="text-agenva-navy/80">
            {{ listError }}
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
          v-else-if="!tickets"
          class="mt-8 text-center text-agenva-navy/70"
          role="status"
        >
          Carregando seus chamados…
        </p>
        <p
          v-else-if="tickets.length === 0"
          class="mt-8 text-center text-agenva-navy/70"
        >
          Você ainda não abriu nenhum chamado.
        </p>

        <ul
          v-else
          class="mt-6 divide-y divide-agenva-navy/10 rounded-2xl border border-agenva-navy/10 bg-white shadow-sm"
        >
          <li
            v-for="t in tickets"
            :key="t.id"
            :class="{ 'bg-agenva-cloud/40': detail && detail.id === t.id }"
          >
            <button
              type="button"
              class="w-full px-4 py-3 text-left"
              :title="'Abrir chamado ' + t.protocol"
              @click="open(t)"
            >
              <span class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-sm font-semibold text-agenva-navy">{{ t.protocol }}</span>
                <AdminTicketStatusBadge :status="t.status" />
              </span>
              <span class="mt-1 block font-semibold text-agenva-navy">{{ t.subject }}</span>
              <span class="block text-sm text-agenva-navy/70">{{ fmt(t.updated_at) }}</span>
            </button>
          </li>
        </ul>

        <div
          v-if="!detail && detailLoading"
          class="mt-8 text-center text-agenva-navy/70"
          role="status"
        >
          Abrindo chamado…
        </div>
        <div
          v-else-if="!detail && actionError"
          class="mt-8 text-center text-red-800"
          role="alert"
        >
          {{ actionError }}
        </div>

        <section
          v-if="detail"
          class="mt-6 rounded-2xl border border-agenva-navy/10 bg-white p-5 shadow-sm"
          aria-label="Detalhe do chamado"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <strong class="text-agenva-navy">{{ detail.subject }}</strong>
              <span class="font-mono text-sm text-agenva-navy/70">{{ detail.protocol }}</span>
              <AdminTicketStatusBadge :status="detail.status" />
            </div>
            <button
              type="button"
              class="rounded-lg border border-agenva-navy/20 px-3 py-1 font-semibold text-agenva-navy"
              title="Fechar detalhe"
              @click="closeDetail"
            >
              Fechar
            </button>
          </div>

          <ol class="mt-4 flex flex-col gap-2.5">
            <li
              v-for="m in detail.thread"
              :key="m.id"
              class="max-w-[85%] rounded-xl border border-agenva-navy/10 p-3"
              :class="m.author_role === 'subscriber' ? 'self-end bg-agenva-cloud/40' : 'self-start bg-white'"
            >
              <span class="text-[11px] font-bold tracking-wide text-agenva-navy/70 uppercase">{{ m.author_role === 'staff' ? 'Suporte' : 'Você' }}</span>
              <p class="mt-1 text-sm whitespace-pre-wrap text-agenva-navy">
                {{ m.body }}
              </p>
              <time
                class="text-[11px] text-agenva-navy/60"
                :datetime="m.created_at"
              >{{ fmt(m.created_at) }}</time>
            </li>
          </ol>

          <p
            v-if="hint()"
            class="mt-4 text-sm text-agenva-navy/70"
            role="note"
          >
            {{ hint() }}
          </p>

          <form
            v-if="!note()"
            class="mt-4 flex flex-col gap-2"
            @submit.prevent="sendReply"
          >
            <textarea
              v-model="reply"
              rows="3"
              class="rounded-lg border border-agenva-navy/20 px-3 py-2.5"
              :disabled="sending"
            />
            <button
              type="submit"
              class="self-start rounded-lg bg-agenva-blue px-4 py-2 font-semibold text-white disabled:opacity-60"
              :disabled="sending"
            >
              Responder
            </button>
          </form>
          <p
            v-else
            class="mt-4 text-sm text-agenva-navy/70"
          >
            {{ note() }}
          </p>

          <p
            v-if="actionError"
            class="mt-3 text-sm text-red-800"
            role="alert"
          >
            {{ actionError }}
          </p>
        </section>
      </template>
    </main>
    <SiteFooter />
  </div>
</template>
