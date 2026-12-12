<script setup lang="ts">
import type { LegalSection } from '~/utils/legalMarkdown'

defineProps<{ sections: LegalSection[] }>()
</script>

<template>
  <nav
    v-if="sections.length"
    class="legal-toc"
    aria-label="Sumário"
  >
    <p class="toc-title">
      Sumário
    </p>
    <ol>
      <li
        v-for="s in sections"
        :key="s.id"
      >
        <a :href="`#${s.id}`">{{ s.title }}</a>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.legal-toc {
  margin: 1.5rem 0 2rem;
  padding: 1rem 1.25rem;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #f8fafc;
}
.toc-title {
  font-weight: 600;
  margin-bottom: 0.5rem;
}
.legal-toc ol {
  margin: 0;
  padding-left: 1.25rem;
  display: grid;
  gap: 0.3rem;
}
.legal-toc a {
  color: #136fd0;
  text-decoration: none;
}
.legal-toc a:hover {
  text-decoration: underline;
}
</style>
