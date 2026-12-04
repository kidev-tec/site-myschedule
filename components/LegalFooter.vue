<script setup lang="ts">
/** Rodapé das páginas de privacidade e termos: sem links (ver LegalHeader). */
const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-agenva-navy/10 bg-white">
    <p class="mx-auto max-w-3xl px-4 py-6 text-center text-xs text-agenva-navy/60">
      © {{ year }} AGENVA. Todos os direitos reservados.
    </p>
  </footer>
</template>
