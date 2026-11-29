"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowUpRight, LogIn, LogOut, MessageCircle, Orbit, Shield, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Avatar, ProfileName, PublicProfile } from "./profile";
import { Notifications } from "./notifications";
import { SeasonalEffects, ThemePicker } from "./themes";
import { ApiError, loadThreads, request, sendCommand, type CommandResult, type ThreadSummary } from "@/lib/api";
import type { Command } from "@/lib/commands";
import { INTENTS, REGISTRATION_ROLES, ROLES, type Intent, type LocalText, type Role } from "@/lib/content";
import { EMPTY, accessOf, normalizeHandle, validHandle, type Account, type Database } from "@/lib/store";

type Orbita = {
  db: Database;
  user?: Account;
  ready: boolean;
  t: (ru: string, en: string) => string;
  local: (text: LocalText) => string;
  mutate: (command: Command) => Promise<CommandResult>;
  threads: ThreadSummary[];
  refreshThreads: () => Promise<void>;
  setSession: (db: Database) => void;
  openAuth: (register?: boolean, next?: string) => void;
  showProfile: (id: string) => void;
  flash: (message: string) => void;
  signOut: () => Promise<void>;
};

const DEVICE_PREFS = "orbita:guest-preferences";
const devicePreferences = (): Pick<Database, "language" | "theme"> => {
  try {
    const saved = JSON.parse(localStorage.getItem(DEVICE_PREFS) || "{}");
    return { language: saved.language === "en" ? "en" : "ru",
      theme: ["dark", "winter", "halloween"].includes(saved.theme) ? saved.theme : "light" };
  } catch { return { language: "ru", theme: "light" }; }
};

const Context = createContext<Orbita | null>(null);
export function useOrbita() {
  const context = useContext(Context);
  if (!context) throw new Error("OrbitaProvider is required");
  return context;
}

export function OrbitaProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<"login" | "register" | "recover" | null>(null);
  const [authNext, setAuthNext] = useState("/dashboard/");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [notice, flash] = useState("");
  const t = (ru: string, en: string) => db.language === "ru" ? ru : en;
  const local = (text: LocalText) => text[db.language === "ru" ? 0 : 1];
  const user = db.accounts.find(account => account.id === db.session);

  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [connectionError, setConnectionError] = useState(false);
  const revision = useRef(0);
  const pending = useRef(0);
  const identity = useRef<string | null>(null);

  const setSession = useCallback((next: Database) => {
    revision.current += 1;
    if (identity.current !== next.session) {
      identity.current = next.session;
      setThreads([]);
    }
    setDb(next.session ? next : { ...next, ...devicePreferences() });
    setConnectionError(false);
    setReady(true);
  }, []);

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const version = revision.current;
    try {
      const { db: next } = await request<{ db: Database }>("/api/orbita/");
      if (revision.current === version && !pending.current) setSession(next);
    } catch {
      if (revision.current === version) setConnectionError(true);
    }
  }, [setSession]);

  const refreshThreads = useCallback(async () => {
    const current = identity.current;
    if (!current || document.visibilityState !== "visible") return;
    try {
      const result = await loadThreads();
      if (identity.current === current) setThreads(result.threads);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) void refresh();
    }
  }, [refresh]);

  useEffect(() => {
    setDb(state => ({ ...state, ...devicePreferences() }));
    const query = new URLSearchParams(window.location.search);
    if (query.get("auth") === "invalid-link") {
      flash(devicePreferences().language === "ru" ? "Ссылка недействительна или истекла." : "This link is invalid or expired.");
    }
    const visible = () => { if (document.visibilityState === "visible") void refresh(); };
    visible();
    const timer = window.setInterval(visible, 35_000);
    document.addEventListener("visibilitychange", visible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
  }, [refresh]);

  const chatOpen = usePathname().startsWith("/messages");
  useEffect(() => {
    if (!user?.id || user.blocked) return;
    void refreshThreads();
    const timer = window.setInterval(() => void refreshThreads(), chatOpen ? 10_000 : 45_000);
    document.addEventListener("visibilitychange", refreshThreads);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshThreads);
    };
  }, [chatOpen, refreshThreads, user?.id, user?.blocked]);

  useEffect(() => {
    if (!db.season.endsAt || db.season.status === "completed") return;
    const timeout = window.setTimeout(() => void refresh(), Math.min(2_147_483_647, Math.max(50, db.season.endsAt - Date.now() + 100)));
    return () => window.clearTimeout(timeout);
  }, [db.season.endsAt, db.season.status, refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = db.theme;
  }, [db.theme]);

  useEffect(() => {
    document.documentElement.lang = db.language;
    document.title = db.language === "ru" ? "ORBITA — стартап за 28 дней" : "ORBITA — build a startup in 28 days";
  }, [db.language]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => flash(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const mutate = useCallback((command: Command): Promise<CommandResult> => {
    if (!identity.current && command.type === "preferences") {
      const old = devicePreferences();
      const next = { language: command.language ?? old.language, theme: command.theme ?? old.theme };
      localStorage.setItem(DEVICE_PREFS, JSON.stringify(next));
      setDb(state => ({ ...state, ...next }));
      return Promise.resolve({ db: { ...EMPTY, ...next } });
    }
    const identityAtClick = identity.current;
    const run = queue.current.catch(() => {}).then(async () => {
      if (identity.current !== identityAtClick) throw new ApiError("unauthenticated", 401);
      pending.current++;
      try {
        const result = await sendCommand(command);
        if (identity.current === identityAtClick) setSession(result.db);
        if (command.type === "invite") void refreshThreads();
        return result;
      } catch (error) {
        if (error instanceof ApiError && (error.code === "account-blocked" || error.status === 401)) setTimeout(() => void refresh(), 0);
        throw error;
      } finally { pending.current--; }
    });
    queue.current = run;
    return run;
  }, [refresh, refreshThreads, setSession]);

  const signOut = useCallback(async () => {
    await queue.current.catch(() => {});
    const result = await request<{ db: Database }>("/api/account/", { mode: "logout" });
    setSession(result.db);
    setProfileId(null);
  }, [setSession]);

  return <Context.Provider value={{ db, user, ready, t, local, mutate, threads, refreshThreads, setSession, flash, signOut, showProfile: setProfileId, openAuth: (register, next = "/dashboard/") => { setAuthNext(next); setAuth(register ? "register" : "login"); } }}>
    <MotionConfig reducedMotion="user">
      <Header />
      <SeasonalEffects theme={db.theme} />
      {connectionError && <aside className="wrap" role="alert">{t("Не удалось связаться с сервером.", "Could not connect to the server.")} <button type="button" className="text-link" onClick={() => void refresh()}>{t("Повторить", "Try again")}</button></aside>}
      {user?.blocked ? <main className="wrap page-space"><div className="preview-sheet access-blocked" role="alert">
        <Shield size={29} aria-hidden /><h1>{t("Аккаунт заблокирован", "Account blocked")}</h1>
        <p>{t("Вход и действия отключены администратором. Для продолжения нужен разблокированный аккаунт.", "An administrator has disabled sign-in and actions. Use an unblocked account to continue.")}</p>
      </div></main> : children}
      <Footer />
      {profileId && !user?.blocked && <Dialog title={t("Профиль участника", "Participant profile")} close={() => setProfileId(null)}><PublicProfile id={profileId} close={() => setProfileId(null)} /></Dialog>}
      <AnimatePresence>
        {auth && !user?.blocked && <Auth key="auth" mode={auth} next={authNext} choose={setAuth} close={() => setAuth(null)} />}
      </AnimatePresence>
      <div role="status" className={notice ? "toast is-visible" : "toast"}>{notice}</div>
    </MotionConfig>
  </Context.Provider>;
}

function Header() {
  const { db, user, ready, t, mutate, threads, openAuth, flash, signOut } = useOrbita();
  const pathname = usePathname();
  const unread = user ? threads.reduce((sum, thread) => sum + thread.unread, 0) : 0;
  return <header className="site-header">
    <div className="wrap header-inner">
      <Link href="/" className="brand" aria-label="ORBITA">
        <span className="brand-mark"><Orbit size={21} strokeWidth={1.9} aria-hidden /></span>ORBITA
      </Link>
      <nav className="navbar" aria-label={t("Навигация", "Navigation")}>
        <Link href="/#projects">{t("Проекты сезона", "Season projects")}</Link>
        <Link href="/#how">{t("Как это работает", "How it works")}</Link>
        <Link href="/news/" aria-current={pathname.startsWith("/news") ? "page" : undefined}>{t("Новости", "News")}</Link>
        <Link href="/team/" aria-current={pathname.startsWith("/team") ? "page" : undefined}>{t("Найти команду", "Find a team")}</Link>
      </nav>
      <div className="header-actions">
        <ThemePicker />
        <div className="language" aria-label={t("Язык", "Language")}>
          {(["ru", "en"] as const).map(language => <button key={language} type="button" aria-label={language === "ru" ? "Русский" : "English"} aria-pressed={db.language === language} onClick={async () => {
            try { await mutate({ type: "preferences", language }); }
            catch { flash(t("Не удалось сохранить язык.", "Could not save your language.")); }
          }}>{language.toUpperCase()}</button>)}
        </div>
        {user?.blocked ? <button className="button outline header-auth" type="button" onClick={async () => {
          try { await signOut(); } catch { flash(t("Не удалось выйти из аккаунта.", "Could not sign out.")); }
        }}><LogOut size={15} aria-hidden />{t("Выйти", "Sign out")}</button> : user ? <div className="header-profile">
          <Notifications />
          <Link href="/messages/" className="header-messages" aria-current={pathname.startsWith("/messages") ? "page" : undefined}
            aria-label={unread ? t(`Сообщения: ${unread} непрочитанных`, `Messages: ${unread} unread`) : t("Сообщения", "Messages")} title={t("Сообщения", "Messages")}>
            <MessageCircle size={19} aria-hidden /><span className="header-messages-text">{t("Сообщения", "Messages")}</span>{unread > 0 && <span className="unread-badge">{unread > 99 ? "99+" : unread}</span>}
          </Link>
          <Avatar profile={user} className="header-avatar" /><span className="profile-name"><ProfileName profile={user} /></span>
          <Link href="/dashboard/" className="button outline header-dash" aria-current={pathname === "/dashboard/" || pathname === "/dashboard" ? "page" : undefined}>{t("Мой кабинет", "Dashboard")}</Link>
        </div> : <button type="button" className="button outline header-auth" disabled={!ready} onClick={() => openAuth()}>
          <LogIn size={15} aria-hidden /><span>{t("Войти / Регистрация", "Sign in / Sign up")}</span>
        </button>}
      </div>
    </div>
  </header>;
}

function Footer() {
  const { t, user } = useOrbita();
  return <footer className="site-footer"><div className="wrap footer-inner">
    <Link className="brand" href="/"><Orbit size={20} aria-hidden /> ORBITA</Link>
    <span>{t("28 дней, чтобы запустить свой проект", "28 days to launch your project")}</span>
    {user && !user.blocked && accessOf(user) === "admin" ? <Link className="text-link" href="/admin/">{t("Панель управления", "Control panel")}</Link> : <span>{t("Демо-инкубатор", "Incubator demo")}</span>}
  </div></footer>;
}

export function Dialog({ title, close, children, variant }: { title: string; close: () => void; children: ReactNode; variant?: "project" }) {
  const { t } = useOrbita();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <motion.dialog ref={ref} className={variant ? "modal modal-project" : "modal"} aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}
    initial={variant ? { opacity: 0, x: 40 } : { opacity: 0, y: 10 }} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0, y: 7 }} transition={{ duration: variant ? .23 : .15 }}>
    <div className="modal-body">
      <div className="modal-heading"><h2>{title}</h2><button className="icon-button" type="button" onClick={close} aria-label={t("Закрыть", "Close")}><X size={20} aria-hidden /></button></div>
      {children}
    </div>
  </motion.dialog>;
}

function Auth({ mode, next, choose, close }: { next: string; mode: "register" | "login" | "recover"; choose: (mode: "register" | "login" | "recover") => void; close: () => void }) {
  const { t, local, setSession } = useOrbita();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const create = mode === "register";
  const recover = mode === "recover";

  function select(mode: "register" | "login" | "recover") {
    setError("");
    setStatus("");
    choose(mode);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    const telegram = normalizeHandle(String(form.get("handle") ?? ""));
    const role = form.get("role") as Role;
    const intent = form.get("intent") as Intent;
    if (create && (!validHandle(telegram) || telegram.startsWith("orbita_demo_"))) {
      setError(t("Укажи ник из 5–32 латинских букв, цифр или подчёркиваний. Первый символ — буква.", "Enter a 5–32 character handle, starting with a letter."));
      return;
    }
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await request<{ db?: Database; confirmation?: boolean; sent?: boolean }>("/api/account/",
        create ? { mode, email, password, name, telegram, role, intent } : recover ? { mode, email } : { mode, email, password });
      if (result.db) {
        setSession(result.db);
        close();
        router.push(next);
      } else {
        setStatus(recover ? t("Если аккаунт существует, письмо со ссылкой уже отправлено.", "If the account exists, a recovery link has been sent.")
          : t("Подтверди email по ссылке из письма, чтобы войти.", "Follow the link in your email to confirm your account."));
      }
    } catch (failure) {
      const code = failure instanceof ApiError ? failure.code : "";
      const messages: Record<string, string> = {
        "account-blocked": t("Аккаунт заблокирован администратором.", "An administrator blocked this account."),
        "confirm-email": t("Подтверди email по ссылке из письма.", "Confirm your email using the link in your inbox."),
        credentials: t("Проверь email и пароль.", "Check your email and password."),
        handle: t("Ник занят или недоступен.", "This handle is already taken or unavailable."),
        "slow-down": t("Слишком много запросов. Попробуй позже.", "Too many requests. Try again later."),
        "signup-failed": t("Проверь email и требования к паролю. Если аккаунт уже есть, попробуй войти.", "Check your email and password requirements. If you already have an account, try signing in."),
      };
      setError(messages[code] ?? t("Не удалось выполнить запрос. Попробуй ещё раз.", "Could not complete the request. Try again."));
    } finally { setBusy(false); }
  }

  return <Dialog title={recover ? t("Восстановление пароля", "Password recovery") : create ? t("Начни участие", "Join the season") : t("Войти в ORBITA", "Sign in to ORBITA")} close={() => { if (!busy) close(); }}>
    <div className="segments auth-modes">
      <button type="button" disabled={busy} aria-pressed={mode === "login"} onClick={() => select("login")}>{t("Войти", "Sign in")}</button>
      <button type="button" disabled={busy} aria-pressed={create} onClick={() => select("register")}>{t("Регистрация", "Sign up")}</button>
    </div>
    <form className="form" onSubmit={submit} key={mode}>
      {create && <>
        <label>{t("Имя", "Name")}<input name="name" maxLength={42} required autoComplete="nickname" /></label>
        <label>{t("Ник", "Handle")}<input name="handle" required maxLength={33} autoCapitalize="none" spellCheck={false} placeholder="@username" /></label>
      </>}
      <label>Email<input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
      {!recover && <label>{t("Пароль", "Password")}<input type="password" name="password" required minLength={8} maxLength={128} autoComplete={create ? "new-password" : "current-password"} /></label>}
      {create && <>
        <label>{t("Твоя роль", "Your role")}<select name="role">{ROLES.map(role => <option key={role} value={role}>{local(REGISTRATION_ROLES[role])}</option>)}</select></label>
        <label>{t("С чего хочешь начать?", "Where do you want to start?")}<select name="intent">{(["idea", "team"] as const).map(intent => <option key={intent} value={intent}>{local(INTENTS[intent])}</option>)}</select></label>
      </>}
      {error && <p role="alert" className="error">{error}</p>}
      {status && <p role="status" className="hint">{status}</p>}
      <button className="button primary" type="submit" disabled={busy}>{busy ? t("Подожди секунду…", "One moment…") : recover ? t("Отправить ссылку", "Send recovery link") : create ? t("Создать профиль", "Create a profile") : t("Войти в кабинет", "Sign in")}<ArrowUpRight size={17} aria-hidden /></button>
      {mode === "login" && <button type="button" className="text-link" onClick={() => select("recover")}>{t("Забыл пароль?", "Forgot your password?")}</button>}
    </form>
  </Dialog>;
}
