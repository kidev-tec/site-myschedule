/**
 * Conta do cliente no site (mesma conta do app: e-mail e senha ou Google).
 * Separada do painel admin: não passa pela allowlist de administradores.
 *
 * Depois de entrar, chama POST /v1/auth/sync, que cria a conta e o negócio
 * (com o período gratuito) para quem ainda não usou o app.
 */
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getIdTokenResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { defineStore } from "pinia";
import { authError } from "~/lib/account";
import { api, setTokenGetter } from "~/lib/api";
import { getCustomerAuth } from "~/lib/firebase";

let initPromise: Promise<void> | null = null;

type State = {
  email: string | null;
  name: string | null;
  /** /auth/sync terminou: já dá para chamar a API de assinatura */
  synced: boolean;
  loading: boolean;
  error: string | null;
  notice: string | null;
};

export const useCustomerStore = defineStore("customer", {
  state: (): State => ({
    email: null,
    name: null,
    synced: false,
    loading: false,
    error: null,
    notice: null,
  }),
  getters: {
    isLoggedIn: (s) => s.email !== null && s.synced,
  },
  actions: {
    ensureInit(): Promise<void> {
      if (!initPromise) initPromise = this.init();
      return initPromise;
    },
    async init() {
      const auth = getCustomerAuth();
      if (!auth) {
        this.error = "Login indisponível no momento.";
        return;
      }
      this.useToken();
      setPersistence(auth, browserLocalPersistence).catch(() => {});
      return new Promise<void>((resolve) => {
        onAuthStateChanged(auth, async (user) => {
          await this.useUser(user);
          resolve();
        });
      });
    },
    /** As chamadas à API passam a usar o login do cliente (não o do painel). */
    useToken() {
      setTokenGetter(async () => {
        const u = getCustomerAuth()?.currentUser;
        return u ? getIdTokenResult(u) : null;
      }, "customer");
    },
    /** Espelha a conta na API (cria na primeira vez). */
    async useUser(user: User | null, name?: string) {
      if (!user?.email) {
        this.email = null;
        this.name = null;
        this.synced = false;
        return;
      }
      this.email = user.email;
      this.name = name ?? user.displayName;
      this.useToken();
      try {
        await api.post("/v1/auth/sync", this.name ? { name: this.name } : {});
        this.synced = true;
      } catch {
        this.synced = false;
        this.error = "Não conseguimos abrir sua conta agora. Tente de novo em instantes.";
      }
    },
    async run(fn: () => Promise<void>) {
      this.loading = true;
      this.error = null;
      this.notice = null;
      try {
        await fn();
        return true;
      } catch (e) {
        this.error = authError((e as { code?: string })?.code ?? "");
        return false;
      } finally {
        this.loading = false;
      }
    },
    login(email: string, password: string) {
      return this.run(async () => {
        const auth = getCustomerAuth();
        if (!auth) throw new Error("sem firebase");
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await this.useUser(cred.user);
      });
    },
    register(name: string, email: string, password: string) {
      return this.run(async () => {
        const auth = getCustomerAuth();
        if (!auth) throw new Error("sem firebase");
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
        await this.useUser(cred.user, name.trim());
      });
    },
    google() {
      return this.run(async () => {
        const auth = getCustomerAuth();
        if (!auth) throw new Error("sem firebase");
        const cred = await signInWithPopup(auth, new GoogleAuthProvider());
        await this.useUser(cred.user);
      });
    },
    resetPassword(email: string) {
      return this.run(async () => {
        const auth = getCustomerAuth();
        if (!auth) throw new Error("sem firebase");
        await sendPasswordResetEmail(auth, email.trim());
        this.notice = "Se houver uma conta com este e-mail, enviamos um link para criar uma senha nova.";
      });
    },
    async logout() {
      const auth = getCustomerAuth();
      if (auth) await signOut(auth).catch(() => {});
      this.email = null;
      this.name = null;
      this.synced = false;
    },
  },
});
