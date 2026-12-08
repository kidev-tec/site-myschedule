<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useAuthStore } from "~/stores/auth";

definePageMeta({ ssr: false, layout: "admin" });
useHead({
  title: "Entrar — Painel AGENVA",
  meta: [{ name: "robots", content: "noindex" }],
});

const auth = useAuthStore();
const email = ref("");
const password = ref("");
const showPassword = ref(false);
const ready = ref(false);
onMounted(() => { ready.value = true; });

async function submit() {
  const ok = await auth.login(email.value, password.value);
  if (ok) navigateTo("/admin");
}
</script>

<template>
  <div class="screen">
    <aside class="brand">
      <div class="logo">
        <img
          src="/agenva_logo.png"
          alt="AGENVA"
        >
      </div>
      <h1>Painel AGENVA</h1>
      <p>Agenda e clientes na palma da mão — gerencie tenants, assinaturas e auditoria da plataforma.</p>
      <ul class="checkline">
        <li>
          <svg
            class="check"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          ><path d="M20 6 9 17l-5-5" /></svg>Tenants e assinaturas Asaas
        </li>
        <li>
          <svg
            class="check"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          ><path d="M20 6 9 17l-5-5" /></svg>Auditoria append-only
        </li>
        <li>
          <svg
            class="check"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          ><path d="M20 6 9 17l-5-5" /></svg>Suspensão com transparência
        </li>
      </ul>
    </aside>
    <main class="form-side">
      <form
        class="card"
        @submit.prevent="submit"
      >
        <h2>Entrar</h2>
        <p class="sub">
          Acesso restrito à equipe AGENVA.
        </p>
        <label for="email">E-mail</label>
        <input
          id="email"
          v-model="email"
          :disabled="!ready"
          type="email"
          required
          autocomplete="username"
          placeholder="voce@agenva"
        >
        <label for="pass">Senha</label>
        <div class="pass-wrap">
          <input
            id="pass"
            v-model="password"
            :disabled="!ready"
            :type="showPassword ? 'text' : 'password'"
            required
            autocomplete="current-password"
            placeholder="••••••••"
          >
          <button
            type="button"
            class="pass-toggle"
            :disabled="!ready"
            :aria-label="showPassword ? 'Esconder senha' : 'Mostrar senha'"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle
                cx="12"
                cy="12"
                r="3"
              />
              <path
                v-if="showPassword"
                d="m3 3 18 18"
              />
            </svg>
          </button>
        </div>
        <ClientOnly>
          <p
            v-if="auth.error"
            class="error"
            role="alert"
          >
            {{ auth.error }}
          </p>
        </ClientOnly>
        <button
          type="submit"
          :disabled="auth.loading || !ready"
        >
          {{ auth.loading ? "Entrando…" : "Entrar" }}
        </button>
        <p class="hint">
          Acesso concedido apenas a contas autorizadas.
        </p>
        <p class="legal-links">
          <NuxtLink
            to="/privacidade"
            target="_blank"
          >Política de Privacidade</NuxtLink>
          <span aria-hidden="true">·</span>
          <NuxtLink
            to="/termos"
            target="_blank"
          >Termos de Uso</NuxtLink>
        </p>
      </form>
    </main>
  </div>
</template>

<style scoped>
@font-face {
  font-family: "Marcellus";
  src: url("/fonts/Marcellus-Regular.ttf");
}
@font-face {
  font-family: "Poppins";
  src: url("/fonts/Poppins-Regular.ttf");
  font-weight: 400;
}
@font-face {
  font-family: "Poppins";
  src: url("/fonts/Poppins-SemiBold.ttf");
  font-weight: 600;
}

.screen {
  --blue: #1e96e8;
  --navy: #16325c;
  --sky: #54b7ea;
  --surface: #f8f9fa;
  min-height: 100vh;
  display: flex;
  font-family: "Poppins", system-ui, sans-serif;
  color: var(--navy);
}

/* Painel esquerdo — marca */
.brand {
  flex: 1.1;
  background: linear-gradient(160deg, var(--blue) 0%, var(--navy) 100%);
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 64px;
  position: relative;
  overflow: hidden;
}
.brand::after {
  content: "";
  position: absolute;
  width: 520px;
  height: 520px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  right: -160px;
  bottom: -160px;
}
.brand .logo {
  width: 72px;
  height: 72px;
  border-radius: 20px;
  background: #fff;
  display: grid;
  place-items: center;
  margin-bottom: 28px;
}
.brand .logo img {
  width: 48px;
  height: 48px;
  border-radius: 12px;
}
.brand h1 {
  font-family: "Marcellus", serif;
  font-size: 44px;
  font-weight: 400;
  margin-bottom: 14px;
}
.brand p {
  max-width: 42ch;
  color: rgba(255, 255, 255, 0.85);
  font-size: 15px;
}
.checkline {
  margin-top: 36px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  list-style: none;
}
.checkline li {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 14px;
}
.checkline .check {
  color: var(--sky);
  flex: none;
}

/* Formulário */
.form-side {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
  background: var(--surface);
}
.card {
  width: 100%;
  max-width: 400px;
}
h2 {
  font-family: "Marcellus", serif;
  font-size: 28px;
  font-weight: 400;
}
.sub {
  font-size: 14px;
  color: #5a6b85;
  margin: 8px 0 32px;
}
label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin: 18px 0 6px;
}
input {
  width: 100%;
  padding: 13px 16px;
  border-radius: 12px;
  border: 1.5px solid rgba(30, 150, 232, 0.4);
  background: rgba(30, 150, 232, 0.06);
  font: inherit;
  font-size: 15px;
  color: var(--navy);
  outline: none;
  transition: border 0.15s;
}
input:focus {
  border-color: var(--blue);
  border-width: 2px;
  background: #fff;
}
.pass-wrap {
  position: relative;
}
.pass-wrap input {
  box-sizing: border-box;
  padding-right: 44px;
}
.pass-toggle {
  color: var(--navy);
  position: absolute;
  top: 50%;
  right: 10px;
  transform: translateY(-50%);
  width: auto;
  margin: 0;
  padding: 4px 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  line-height: 1;
}
button {
  width: 100%;
  margin-top: 28px;
  padding: 14px;
  border: none;
  border-radius: 12px;
  background: var(--blue);
  color: #fff;
  font: inherit;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: background 0.15s;
}
button:hover:not(:disabled) {
  background: #1573b5;
}
.hint {
  margin-top: 22px;
  font-size: 12.5px;
  color: #8b98ad;
  text-align: center;
}
.legal-links {
  margin-top: 10px;
  font-size: 12.5px;
  text-align: center;
}
.legal-links a {
  color: #1e96e8;
  text-decoration: none;
}
.legal-links a:hover {
  text-decoration: underline;
}
.legal-links span {
  color: #8b98ad;
  margin: 0 6px;
}
.error {
  font-size: 13px;
  color: #c62828;
  margin-top: 14px;
}

@media (max-width: 860px) {
  .screen {
    flex-direction: column;
  }
  .brand {
    flex: none;
    padding: 40px 24px;
    text-align: center;
    align-items: center;
  }
  .checkline {
    display: none;
  }
  .brand .logo {
    margin: 0 auto 16px;
  }
  .brand h1 {
    font-size: 30px;
  }
  .form-side {
    padding: 32px 20px;
  }
}
</style>
