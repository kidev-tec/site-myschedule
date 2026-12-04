/**
 * Auth store — sessão Firebase individual por admin (decisão nº 2).
 * Allowlist é filtro de UX: email fora → nem chama a API; email dentro mas
 * sem role no banco → API responde 403 → logout imediato + mensagem neutra.
 *
 * `ensureInit()`: init é idempotente e o middleware ESPERA a reidratação da
 * sessão (onAuthStateChanged) antes de decidir redirecionar — sem isso,
 * refresh em /admin desloga porque o Pinia nasce vazio.
 */
import {
  browserLocalPersistence,
  getIdTokenResult,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { defineStore } from "pinia";
import { api, ApiError, setTokenGetter } from "~/lib/api";
import { getFirebaseAuth, isAllowedEmail } from "~/lib/firebase";

let initPromise: Promise<void> | null = null;

type State = {
  email: string | null;
  loading: boolean;
  error: string | null;
  /** 403 da API: conta autenticada sem role platform_admin */
  forbidden: boolean;
};

export const useAuthStore = defineStore("auth", {
  state: (): State => ({ email: null, loading: false, error: null, forbidden: false }),
  getters: {
    isLoggedIn: (s) => s.email !== null && !s.forbidden,
  },
  actions: {
    /** As chamadas à API passam a usar o login do painel (não o do cliente). */
    useToken() {
      setTokenGetter(async () => {
        const u = getFirebaseAuth()?.currentUser;
        return u ? getIdTokenResult(u) : null;
      }, "admin");
    },
    /** Idempotente: retorna a mesma promise enquanto a sessão reidrata. */
    ensureInit(): Promise<void> {
      if (!initPromise) initPromise = this.init();
      return initPromise;
    },
    async init() {
      const auth = getFirebaseAuth();
      if (!auth) {
        this.error = "Firebase não configurado.";
        return;
      }
      this.useToken();
      setPersistence(auth, browserLocalPersistence).catch(() => {});
      return new Promise<void>((resolve) => {
        onAuthStateChanged(auth, async (user) => {
          if (!user?.email) {
            this.email = null;
            resolve();
            return;
          }
          this.email = user.email;
          if (!isAllowedEmail(user.email)) {
            // allowlist de UX: não tenta a API; desloga com mensagem neutra
            await signOut(auth).catch(() => {});
            this.email = null;
            this.forbidden = true;
            this.error = "Conta não autorizada para este painel.";
            resolve();
            return;
          }
          // autoridade final: API valida role platform_admin no banco
          this.useToken();
          try {
            await api.get("/v1/admin/tenants?page_size=1");
            this.forbidden = false;
          } catch (e) {
            if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
              await signOut(auth).catch(() => {});
              this.email = null;
              this.forbidden = true;
              this.error =
                e.status === 403
                  ? "Conta sem permissão de administrador."
                  : "Sessão expirada. Entre novamente.";
            }
          }
          resolve();
        });
      });
    },
    async login(email: string, password: string) {
      this.loading = true;
      this.error = null;
      this.forbidden = false;
      const normalized = email.trim().toLowerCase();
      try {
        if (!isAllowedEmail(normalized)) {
          this.forbidden = true;
          this.error = "Conta não autorizada para este painel.";
          return false;
        }
        const auth = getFirebaseAuth();
        if (!auth) {
          this.error = "Firebase não configurado.";
          return false;
        }
        await signInWithEmailAndPassword(auth, normalized, password);
        // onAuthStateChanged faz a checagem de role na API
        return true;
      } catch (e) {
        const code = (e as { code?: string })?.code ?? "";
        console.error("[auth.login] firebase error code:", code, JSON.stringify(String(e)));
        if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
          this.error = "E-mail ou senha inválidos.";
        } else if (code === "auth/too-many-requests") {
          this.error = "Muitas tentativas. Aguarde alguns minutos.";
        } else if (code === "auth/unauthorized-domain") {
          this.error =
            "Domínio não autorizado para login. Adicione agenva.app.br aos domínios autorizados no Firebase Console.";
        } else if (code === "auth/network-request-failed" || code === "auth/internal-error") {
          this.error = "Falha de conexão. Verifique a internet e tente novamente.";
        } else {
          this.error = "Falha de conexão. Verifique a internet e tente novamente.";
        }
        return false;
      } finally {
        this.loading = false;
      }
    },
    async logout() {
      const auth = getFirebaseAuth();
      if (auth) await signOut(auth).catch(() => {});
      this.email = null;
      this.forbidden = false;
      this.error = null;
    },
  },
});
