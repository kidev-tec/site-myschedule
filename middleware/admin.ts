/**
 * Guard de sessão admin (client-only nas páginas ssr:false).
 * NÃO substitui a API: toda ação continua sujeita a 401/403 do admin-guard.
 *
 * Espera a reidratação da sessão (ensureInit) ANTES de decidir: sem isso o
 * refresh em /admin desloga, porque o Pinia nasce vazio e o middleware
 * redireciona pro login antes do onAuthStateChanged restaurar o usuário.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return;
  const auth = useAuthStore();
  await auth.ensureInit();
  auth.useToken();
  if (to.path !== "/admin/login" && !auth.isLoggedIn) {
    return navigateTo("/admin/login");
  }
  if (to.path === "/admin/login" && auth.isLoggedIn) {
    return navigateTo("/admin");
  }
});
