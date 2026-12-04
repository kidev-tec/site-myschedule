/**
 * Config Firebase do admin (email/senha por admin; sem sessão compartilhada).
 * NUXT_PUBLIC_ADMIN_EMAILS é allowlist de UX — a autoridade SEMPRE é a API
 * (users.role = 'platform_admin'); allowlist isolada no bundle é bypassável.
 */
import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { adminEnv } from "./env";

export const isFirebaseConfigured = () => {
  const e = adminEnv();
  return Boolean(e.firebaseApiKey && e.firebaseAuthDomain && e.firebaseProjectId);
};

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _customerApp: FirebaseApp | null = null;
let _customerAuth: Auth | null = null;

/** Lazy: só inicializa se configurado — evita crash do SSG no build. */
export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  const e = adminEnv();
  _app ??= initializeApp({
    apiKey: e.firebaseApiKey,
    authDomain: e.firebaseAuthDomain,
    projectId: e.firebaseProjectId,
  });
  _auth ??= getAuth(_app);
  return _auth;
}

/**
 * Sessão do cliente (/assinatura, /promo) separada da do painel: outro app
 * Firebase guarda o login em outro lugar. Assim o painel, que desloga quem
 * não é administrador, nunca derruba o cliente (nem em outra aba).
 */
export function getCustomerAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  const e = adminEnv();
  _customerApp ??= initializeApp(
    {
      apiKey: e.firebaseApiKey,
      authDomain: e.firebaseAuthDomain,
      projectId: e.firebaseProjectId,
    },
    "customer",
  );
  _customerAuth ??= getAuth(_customerApp);
  return _customerAuth;
}

export { adminAllowlist, isAllowedEmail } from "./allowlist";
