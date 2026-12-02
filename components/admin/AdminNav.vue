<script setup lang="ts">
/**
 * AdminNav — menu lateral do painel (SPEC-admin-mvp2 RF-05/RF-06).
 * Some no /admin/login; logout direto (sem confirmação, painel interno).
 */
import { computed } from "vue";
import { useAuthStore } from "~/stores/auth";

const route = useRoute();
const auth = useAuthStore();

const show = computed(() => route.path !== "/admin/login");

const items = [
  { to: "/admin", label: "Estabelecimentos", icon: "🏬" },
  { to: "/admin/users", label: "Usuários", icon: "👤" },
  { to: "/admin/subscribers", label: "Assinantes", icon: "💳" },
  { to: "/admin/profissionais", label: "Profissionais", icon: "🤝" },
  { to: "/admin/audit", label: "Auditoria", icon: "🧾" },
];

async function sair() {
  await auth.logout();
  navigateTo("/admin/login");
}
</script>

<template>
  <nav
    v-if="show"
    class="nav"
    aria-label="Menu do painel"
  >
    <div class="brand">
      <span class="check">✓</span>
      <span class="name">AGENVA</span>
    </div>
    <ul>
      <li
        v-for="i in items"
        :key="i.to"
      >
        <NuxtLink
          :to="i.to"
          class="link"
          :class="{ active: route.path === i.to }"
        >
          <span class="icon">{{ i.icon }}</span>
          <span>{{ i.label }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div class="foot">
      <span
        v-if="auth.email"
        class="who"
      >{{ auth.email }}</span>
      <button
        type="button"
        class="sair"
        title="Encerrar sessão"
        @click="sair"
      >
        <span class="icon">⎋</span> Sair
      </button>
    </div>
  </nav>
</template>

<style scoped>
.nav {
  display: flex;
  flex-direction: column;
  width: 216px;
  flex-shrink: 0;
  background: #0b2239;
  color: #eaf2fb;
  min-height: 100svh;
  position: sticky;
  top: 0;
}
.brand {
  display: flex;
  align-items: center;
  gap: .5rem;
  padding: 1.25rem 1rem .9rem;
  font-family: "Marcellus", serif;
  font-size: 1.15rem;
  letter-spacing: .04em;
  border-bottom: 1px solid rgba(255,255,255,.12);
}
.check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: #136fd0;
  color: #fff;
  font-size: .9rem;
}
ul { list-style: none; padding: .5rem .6rem; margin: 0; flex: 1; }
.link {
  display: flex;
  align-items: center;
  gap: .6rem;
  padding: .55rem .7rem;
  border-radius: 10px;
  color: #cfe0f2;
  text-decoration: none;
  font-size: .93rem;
  transition: background .18s, color .18s;
  cursor: pointer;
}
.link:hover { background: rgba(19,111,208,.25); color: #fff; }
.link.active { background: #136fd0; color: #fff; }
.icon { width: 1.2rem; text-align: center; }
.foot {
  padding: .8rem 1rem 1.1rem;
  border-top: 1px solid rgba(255,255,255,.12);
  display: flex;
  flex-direction: column;
  gap: .45rem;
}
.who {
  font-size: .78rem;
  color: #9db8d4;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sair {
  display: flex;
  align-items: center;
  gap: .5rem;
  padding: .5rem .7rem;
  border: 1px solid rgba(255,255,255,.25);
  border-radius: 10px;
  background: transparent;
  color: #eaf2fb;
  font: inherit;
  font-size: .9rem;
  cursor: pointer;
  transition: background .18s;
}
.sair:hover { background: rgba(220,38,38,.35); border-color: #dc2626; }

@media (max-width: 767px) {
  .nav { width: 100%; flex-direction: row; align-items: center; min-height: auto; position: static; }
  ul { display: flex; gap: .25rem; padding: .5rem; overflow-x: auto; }
  .brand { border: none; padding: .6rem .9rem; }
  .link { padding: .4rem .6rem; white-space: nowrap; }
  .foot { border: none; margin-left: auto; flex-direction: row; align-items: center; padding: .5rem .8rem; }
  .who { display: none; }
}
</style>
