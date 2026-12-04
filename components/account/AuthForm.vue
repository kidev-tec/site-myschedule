<script setup lang="ts">
/** Entrar ou criar a conta AGENVA (a mesma do app). */
import { computed, ref } from 'vue'
import { useCustomerStore } from '~/stores/customer'

const customer = useCustomerStore()
const mode = ref<'login' | 'register' | 'reset'>('login')
const name = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)

const title = computed(() =>
  mode.value === 'register'
    ? 'Criar sua conta'
    : mode.value === 'reset'
      ? 'Criar uma senha nova'
      : 'Entrar na sua conta',
)

function go(m: typeof mode.value) {
  mode.value = m
  customer.error = null
  customer.notice = null
}

async function submit() {
  if (mode.value === 'register') {
    await customer.register(name.value, email.value, password.value)
  } else if (mode.value === 'reset') {
    await customer.resetPassword(email.value)
  } else {
    await customer.login(email.value, password.value)
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-md rounded-2xl border border-agenva-navy/10 bg-white p-6 text-left shadow-sm">
    <h2 class="text-xl font-extrabold text-agenva-navy">
      {{ title }}
    </h2>
    <p
      v-if="mode !== 'reset'"
      class="mt-1 text-sm text-agenva-navy/70"
    >
      É a mesma conta do app AGENVA.
    </p>

    <button
      v-if="mode !== 'reset'"
      type="button"
      class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-agenva-navy/20 px-4 py-3 font-semibold text-agenva-navy hover:bg-agenva-cloud/40 disabled:opacity-60"
      :disabled="customer.loading"
      @click="customer.google()"
    >
      <svg
        viewBox="0 0 24 24"
        class="size-5"
        aria-hidden="true"
      ><path
        fill="#4285F4"
        d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.3-4.7 3.3-8z"
      /><path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"
      /><path
        fill="#FBBC05"
        d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8z"
      /><path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"
      /></svg>
      Continuar com Google
    </button>
    <p
      v-if="mode !== 'reset'"
      class="my-4 text-center text-xs uppercase tracking-wide text-agenva-navy/50"
    >
      ou com e-mail
    </p>

    <form
      class="space-y-3"
      :class="mode === 'reset' ? 'mt-4' : ''"
      @submit.prevent="submit"
    >
      <label
        v-if="mode === 'register'"
        class="block text-sm font-semibold text-agenva-navy"
      >
        Seu nome
        <input
          v-model="name"
          type="text"
          autocomplete="name"
          required
          class="mt-1 w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
        >
      </label>
      <label class="block text-sm font-semibold text-agenva-navy">
        E-mail
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          required
          class="mt-1 w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
        >
      </label>
      <label
        v-if="mode !== 'reset'"
        class="block text-sm font-semibold text-agenva-navy"
      >
        Senha
        <span class="mt-1 flex items-center gap-2">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            minlength="6"
            required
            class="w-full rounded-lg border border-agenva-navy/20 px-3 py-2.5 text-base font-normal"
          >
          <button
            type="button"
            class="shrink-0 rounded-lg px-2 py-2 text-sm font-semibold text-agenva-blue"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Ocultar' : 'Mostrar' }}
          </button>
        </span>
      </label>

      <p
        v-if="customer.error"
        class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
        role="alert"
      >
        {{ customer.error }}
      </p>
      <p
        v-if="customer.notice"
        class="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800"
        role="status"
      >
        {{ customer.notice }}
      </p>

      <button
        type="submit"
        class="w-full rounded-xl bg-agenva-blue px-4 py-3 text-base font-bold text-white hover:bg-agenva-navy disabled:opacity-60"
        :disabled="customer.loading"
      >
        {{ customer.loading ? 'Aguarde…' : mode === 'register' ? 'Criar conta' : mode === 'reset' ? 'Enviar link' : 'Entrar' }}
      </button>
    </form>

    <div class="mt-4 space-y-1 text-center text-sm">
      <p v-if="mode === 'login'">
        Ainda não tem conta?
        <button
          type="button"
          class="font-semibold text-agenva-blue underline"
          @click="go('register')"
        >
          Criar conta
        </button>
      </p>
      <p v-else>
        Já tem conta?
        <button
          type="button"
          class="font-semibold text-agenva-blue underline"
          @click="go('login')"
        >
          Entrar
        </button>
      </p>
      <p v-if="mode === 'login'">
        <button
          type="button"
          class="font-semibold text-agenva-blue underline"
          @click="go('reset')"
        >
          Esqueci minha senha
        </button>
      </p>
    </div>
  </div>
</template>
