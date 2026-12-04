<script setup lang="ts">
/**
 * AdminNav — menu lateral do painel (SPEC-admin-mvp2 RF-05/RF-06).
 * Ícones: SVG inline (paths estilo Lucide, stroke 1.75) — sem dep de lib.
 * Some no /admin/login; logout direto (sem confirmação, painel interno).
 */
import { computed } from "vue";
import { useAuthStore } from "~/stores/auth";

const route = useRoute();
const auth = useAuthStore();

const show = computed(() => route.path !== "/admin/login");

const items = [
  { to: "/admin", label: "Visão geral", name: "chart" },
  { to: "/admin/tenants", label: "Estabelecimentos", name: "store" },
  { to: "/admin/chamados", label: "Chamados", name: "chat" },
  { to: "/admin/users", label: "Usuários", name: "users" },
  { to: "/admin/subscribers", label: "Assinantes", name: "card" },
  { to: "/admin/planos", label: "Planos e preços", name: "tag" },
  { to: "/admin/links", label: "Links de promoção", name: "link" },
  { to: "/admin/profissionais", label: "Profissionais", name: "link" },
  { to: "/admin/audit", label: "Auditoria", name: "doc" },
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
      <img
        class="logo"
        src="/agenva_logo.png"
        alt="AGENVA"
      >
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
          <svg
            class="icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <template v-if="i.name === 'chart'">
              <path d="M3 3v16a2 2 0 0 0 2 2h16" />
              <path d="M7 15l4-6 3 4 4-7" />
            </template>
            <template v-else-if="i.name === 'store'">
              <path d="M3 9h1v10h16V9h1" />
              <path d="M3 9 5.5 4h13L21 9" />
              <path d="M9 19v-6h6v6" />
            </template>
            <template v-else-if="i.name === 'chat'">
              <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
            </template>
            <template v-else-if="i.name === 'users'">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle
                cx="9"
                cy="7"
                r="4"
              />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </template>
            <template v-else-if="i.name === 'card'">
              <rect
                x="2"
                y="5"
                width="20"
                height="14"
                rx="2"
              />
              <path d="M2 10h20" />
            </template>
            <template v-else-if="i.name === 'tag'">
              <path d="M12 2H3v9l10 10 8.5-8.5Z" />
              <circle
                cx="7.5"
                cy="6.5"
                r="1"
              />
            </template>
            <template v-else-if="i.name === 'link'">
              <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
              <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
            </template>
            <template v-else>
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
              <path d="M14 2v5h6" />
              <path d="M8 13h8" />
              <path d="M8 17h5" />
            </template>
          </svg>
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
        <svg
          class="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
        <span>Sair</span>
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
.logo {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  flex-shrink: 0;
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
.icon { width: 17px; height: 17px; flex-shrink: 0; }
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
