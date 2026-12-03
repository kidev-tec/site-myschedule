<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "~/stores/auth";

const auth = useAuthStore();
const email = ref("");
const password = ref("");
const showPass = ref(false);

async function submit() {
  const ok = await auth.login(email.value, password.value);
  if (ok) navigateTo("/admin");
}

</script>

<template>
  <div class="screen">
    <aside class="brand">
      <div class="logo">
        <img src="/agenva_logo.png" alt="AGENVA">
      </div>
      <h1>Painel AGENVA</h1>
      <p>Agenda e clientes na palma da mão — gerencie tenants, assinaturas e auditoria da plataforma.</p>
    </aside>
    <main class="form-side">
      <form class="card" @submit.prevent="submit">
        <h2>Entrar</h2>
        <p class="sub">Acesso restrito à equipe AGENVA.</p>
        <label for="email">E-mail</label>
        <input
          id="email"
          v-model="email"
          type="email"
          required
          autocomplete="username"
          placeholder="voce@agenva"
        >
        <label for="pass">Senha</label>
        <input
          id="pass"
          v-model="password"
          :type="showPass ? 'text' : 'password'"
          required
          autocomplete="current-password"
          placeholder="••••••••"
        >
        <button type="submit" :disabled="auth.loading">
          {{ auth.loading ? "Entrando…" : "Entrar" }}
        </button>
        <button
          type="button"
          class="toggle-btn"
          @click="showPass = !showPass"
        >
          {{ showPass ? "Esconder senha" : "Mostrar senha" }}
        </button>
        <p v-if="auth.error" class="error" role="alert">
          {{ auth.error }}
        </p>
        <p class="hint">Acesso concedido apenas a contas autorizadas.</p>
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
.form-side {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 20px;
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
  box-sizing: border-box;
}
input:focus {
  border-color: var(--blue);
  border-width: 2px;
  background: #fff;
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
button:disabled {
  opacity: .45;
  cursor: default;
}
.toggle-btn {
  margin-top: 12px;
  width: auto;
  padding: 6px 14px;
  font-size: 13px;
  border: 1px solid rgba(30, 150, 232, 0.4);
  border-radius: 6px;
  background: transparent;
  color: var(--navy);
  text-transform: none;
}
.toggle-btn:hover:not(:disabled) {
  background: rgba(30, 150, 232, 0.08);
  border-color: var(--blue);
}
.error {
  font-size: 13px;
  color: #c62828;
  margin-top: 14px;
}
.hint {
  margin-top: 22px;
  font-size: 12.5px;
  color: #8b98ad;
  text-align: center;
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
