<script setup lang="ts">
import { site, siteUrl } from '~/data/site'
import termsMd from '~/content/legal/termos.md?raw'
import { extractLegalHeader, extractToc, renderLegalMarkdown } from '~/utils/legalMarkdown'

useHead({
  title: 'Termos de Uso — AGENVA',
  meta: [
    {
      name: 'description',
      content: 'Condições de uso do aplicativo AGENVA: conta, agendamentos, assinatura e cancelamento.',
    },
  ],
  link: [{ rel: 'canonical', href: `${siteUrl}/termos` }],
})

const header = extractLegalHeader(termsMd)
const toc = extractToc(header.body)
const bodyHtml = renderLegalMarkdown(header.body)
</script>

<template>
  <div>
    <LegalHeader />
    <main
      id="conteudo"
      class="mx-auto max-w-3xl px-4 py-10"
    >
      <article class="legal">
        <h1>{{ header.title }}</h1>
        <p class="legal-date">
          {{ header.date }}
        </p>
        <p class="legal-source">
          Documento oficial do aplicativo AGENVA (versão de {{ site.legal.termsUpdated }}).
        </p>
        <LegalToc :sections="toc" />
        <!-- Seguro por construção: todo texto é escapado em utils/legalMarkdown.ts -->
        <div v-html="bodyHtml" />
      </article>
    </main>
    <LegalFooter />
  </div>
</template>
