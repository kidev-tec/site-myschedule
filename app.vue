<script setup lang="ts">
import { site, siteUrl } from '~/data/site'

const schema = [
  {
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: site.brand.name,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/og-image.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: site.contact.telephone,
      contactType: 'customer support',
      availableLanguage: ['pt-BR'],
    },
  },
  {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: `${siteUrl}/`,
    name: site.seo.title,
    inLanguage: 'pt-BR',
    publisher: { '@id': `${siteUrl}/#organization` },
  },
  {
    '@type': 'MobileApplication',
    name: site.brand.name,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Android, iOS',
    description: site.seo.description,
  },
  {
    '@type': 'FAQPage',
    '@id': `${siteUrl}/#faq`,
    mainEntity: site.faq.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  },
]

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }),
    },
  ],
})
</script>

<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
