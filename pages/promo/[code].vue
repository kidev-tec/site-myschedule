<script setup lang="ts">
/**
 * /promo/CODIGO — aparece quando o link não abriu o app sozinho.
 * Não mostra preço: quem confere se a promoção vale é o app, já com a conta.
 */
import { onMounted, ref } from 'vue'
import { site, siteUrl } from '~/data/site'
import { promoAppUrl, promoCode, promoUrl } from '~/lib/promo-links'

const route = useRoute()
const code = promoCode(route.params.code)
const copied = ref(false)
const canCopy = ref(false)

useHead({
  title: 'Promoção AGENVA',
  meta: [{ name: 'robots', content: 'noindex' }],
})

onMounted(() => {
  canCopy.value = Boolean(window.navigator.clipboard)
})

async function copy() {
  if (!code) return
  try {
    await window.navigator.clipboard.writeText(promoUrl(siteUrl, code))
    copied.value = true
  } catch {
    canCopy.value = false
  }
}
</script>

<template>
  <div>
    <SiteHeader />
    <main
      id="conteudo"
      class="mx-auto max-w-xl px-4 py-14 text-center"
    >
      <template v-if="code">
        <h1 class="text-2xl font-extrabold text-agenva-navy md:text-3xl">
          Você recebeu uma promoção
        </h1>
        <p class="mt-3 text-agenva-navy/75">
          Abra no app AGENVA para ver o plano e o preço.
        </p>
        <a
          :href="promoAppUrl(code)"
          class="mt-8 inline-block w-full rounded-xl bg-agenva-blue px-8 py-4 text-lg font-bold text-white hover:bg-agenva-sky sm:w-auto"
        >
          Abrir no app
        </a>

        <div class="mt-10 rounded-2xl bg-agenva-cloud/40 p-6 text-left">
          <h2 class="font-bold text-agenva-navy">
            O app não abriu?
          </h2>
          <ol class="mt-2 list-decimal pl-5 text-sm leading-relaxed text-agenva-navy/80">
            <li>Abra o AGENVA e entre na sua conta.</li>
            <li>Em Configurações, toque em Assinar agora.</li>
            <li>Toque em “Tenho um link de promoção”.</li>
            <li>Cole o link ou digite o código abaixo.</li>
          </ol>
          <p class="mt-4 text-center text-2xl font-extrabold tracking-widest text-agenva-navy">
            {{ code }}
          </p>
          <button
            v-if="canCopy"
            type="button"
            class="mx-auto mt-3 block rounded-lg border border-agenva-blue px-4 py-2 text-sm font-semibold text-agenva-blue"
            @click="copy"
          >
            {{ copied ? 'Link copiado' : 'Copiar link' }}
          </button>
        </div>

        <p class="mt-8 text-sm text-agenva-navy/75">
          Ainda não tem o app?
          <NuxtLink
            to="/#baixar"
            class="font-semibold text-agenva-blue underline"
          >Veja como baixar</NuxtLink>
          ou
          <a
            :href="site.contact.whatsappUrl"
            class="font-semibold text-agenva-blue underline"
            rel="noopener"
          >fale no WhatsApp</a>.
          Depois, toque no link de novo.
        </p>
      </template>
      <template v-else>
        <h1 class="text-2xl font-extrabold text-agenva-navy">
          Link de promoção inválido
        </h1>
        <p class="mt-3 text-agenva-navy/75">
          Confira se o link está completo ou peça um novo.
        </p>
      </template>
    </main>
    <SiteFooter />
  </div>
</template>
