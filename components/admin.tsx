"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, Crown, Newspaper, Plus, Search, Shield, Trash2, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { seasonDate, STATUS_LABELS } from "@/lib/seasons";
import { ACCESS, accessOf, allSeasons, hasSeason, type Access, type Account } from "@/lib/store";
import { NewsComposer } from "./news";
import { Avatar } from "./profile";
import { Dialog, useOrbita } from "./provider";
import { SeasonBanner, SeasonEditor } from "./season";

const TABS = ["seasons", "users", "news"] as const;
const TAB_ICONS = { seasons: CalendarDays, users: Users, news: Newspaper };

export function Admin() {
  const { ready, user, t } = useOrbita();
  const [tab, setTab] = useState<typeof TABS[number]>("seasons");
  if (!ready) return <main className="wrap page-space"><p className="hint">{t("Загружаем…", "Loading…")}</p></main>;
  if (!user || user.blocked || accessOf(user) !== "admin") return <main className="wrap page-space">
    <div className="preview-sheet"><Shield size={25} aria-hidden /><h1>{t("Доступ ограничен", "Access restricted")}</h1>
      <Link className="text-link" href="/">{t("На главную", "Back home")}</Link></div>
  </main>;
  const labels = { seasons: t("Потоки", "Seasons"), users: t("Пользователи и модерация", "Users and moderation"), news: t("Новости и анонсы", "News and announcements") };
  return <main className="wrap page-space admin-page">
    <header className="workspace-intro"><div><p className="eyebrow">{t("Администрирование ORBITA", "ORBITA administration")}</p>
      <h1>{t("Панель управления", "Control panel")}</h1></div>
      <span className="admin-marker"><Crown size={16} aria-hidden />{t("Администратор", "Administrator")}</span>
    </header>
    <nav className="segments admin-tabs" aria-label={t("Разделы управления", "Control panel sections")}>
      {TABS.map(item => {
        const Icon = TAB_ICONS[item];
        return <button type="button" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}><Icon size={16} aria-hidden />{labels[item]}</button>;
      })}
    </nav>
    {tab === "seasons" ? <SeasonControl /> : tab === "users" ? <Moderation /> : <section className="admin-panel admin-news">
      <h2>{t("Публикация новости", "Publish an article")}</h2>
      <NewsComposer /><Link className="text-link" href="/news/">{t("Открыть ленту новостей", "Open the news feed")}<ArrowUpRight size={15} aria-hidden /></Link>
    </section>}
  </main>;
}

function SeasonControl() {
  const { db, user, t, local, flash, mutate } = useOrbita();
  const [modal, setModal] = useState<"launch" | "edit" | "close" | "finish" | "delete" | null>(null);
  const [error, setError] = useState("");
  const current = db.season;
  const exists = hasSeason(db);
  const currentProjects = db.projects.filter(project => project.seasonId === current.id);
  const titles = {
    launch: t("Запустить новый сезон", "Launch a new season"), edit: t("Настроить поток", "Edit cohort"),
    close: t("Досрочно закрыть набор?", "Close enrollment early?"), finish: t("Завершить сезон?", "Finish the season?"),
    delete: t("Удалить текущий сезон?", "Delete the current season?"),
  };

  function open(next: typeof modal) { setError(""); setModal(next); }

  async function launch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const pair = (name: string) => [field(name), field(name + "En") || field(name)] as const;
    try {
      await mutate({ type: "startSeason", name: pair("name"), theme: pair("theme"), description: pair("description") });
      setModal(null);
      flash(t("Сезон запущен. Набор открыт на 28 дней.", "Season launched. Enrollment is open for 28 days."));
    } catch {
      setError(t("Не удалось запустить сезон. Заполни название, тему и описание.", "Could not launch the season. Enter its name, theme, and description."));
    }
  }

  async function confirm() {
    if (!user || !modal) return;
    try {
      await mutate(modal === "delete" ? { type: "deleteSeason", id: current.id }
        : { type: "statusSeason", id: current.id, status: modal === "finish" ? "completed" : "closed" });
      setModal(null);
      flash(modal === "delete" ? t("Сезон удалён.", "Season deleted.") : t("Статус сезона обновлён.", "Season status updated."));
    } catch {
      setError(t("Не удалось изменить текущий сезон.", "Could not update the current season."));
    }
  }

  return <section className="admin-panel">
    <header className="admin-row"><h2>{t("Управление сезонами", "Manage seasons")}</h2>
      <button className="button primary" type="button" onClick={() => open("launch")}><Plus size={17} aria-hidden />{titles.launch}</button>
    </header>
    <SeasonBanner compact />
    {exists && <div className="actions season-admin-actions">
      <button className="button outline" type="button" onClick={() => open("edit")}>{t("Редактировать", "Edit")}</button>
      {current.status === "open" && <button className="button outline" type="button" onClick={() => open("close")}>{t("Досрочно закрыть набор", "Close enrollment early")}</button>}
      {current.status !== "completed" && <button className="button outline" type="button" onClick={() => open("finish")}>{t("Завершить сезон", "Finish season")}</button>}
      <button className="button outline danger" type="button" onClick={() => open("delete")}><Trash2 size={16} aria-hidden />{t("Удалить сезон", "Delete season")}</button>
    </div>}
    <ul className="admin-season-list">{allSeasons(db).map(season => <li key={season.id}>
      <div><strong>{local(season.name)}</strong><p>{local(season.theme)}</p></div>
      <small>{seasonDate(season.start, db.language)} — {seasonDate(season.finale, db.language)}</small>
      <span className="status-pill">{local(STATUS_LABELS[season.status])}</span>
    </li>)}</ul>
    {modal && <Dialog title={titles[modal]} close={() => setModal(null)}>
      {modal === "edit" ? <SeasonEditor close={() => setModal(null)} /> : modal === "launch" ? <form className="form" onSubmit={launch}>
        <label>{t("Название сезона", "Season name")}<input name="name" required maxLength={48} /></label>
        <label>{t("Тема сезона", "Season theme")}<input name="theme" required maxLength={95} /></label>
        <label>{t("Описание сезона", "Season description")}<textarea name="description" required maxLength={800} rows={3} /></label>
        <details className="news-translation"><summary>{t("Добавить английскую версию", "Add an English version")}</summary>
          <label>{t("Название · EN", "Name · EN")}<input name="nameEn" maxLength={48} /></label>
          <label>{t("Тема · EN", "Theme · EN")}<input name="themeEn" maxLength={95} /></label>
          <label>{t("Описание · EN", "Description · EN")}<textarea name="descriptionEn" maxLength={800} rows={3} /></label>
        </details>
        <p className="hint">{t("Таймер на 28 дней стартует сразу. Текущий поток будет завершён, а его проекты останутся в истории.", "The 28-day timer starts immediately. The current cohort will close and its projects will remain in the archive.")}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary" type="submit">{titles.launch}</button>
      </form> : <div className="form">
        <p>{modal === "delete"
          ? t(`«${local(current.name)}» и его проекты будут удалены для всех участников. Пользовательских проектов: ${currentProjects.length}. Отчёты, заявки и командные чаты этого сезона также будут удалены.`, `“${local(current.name)}” and its projects will be deleted for all participants. Participant projects: ${currentProjects.length}. This includes cohort reports, applications, and team chats.`)
          : t("Новые проекты и набор в команды будут закрыты. Проекты останутся в истории.", "Project creation and team recruitment will close. Existing projects will remain available.")}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions"><button type="button" className={`button ${modal === "delete" ? "danger-solid" : "primary"}`} onClick={confirm}>{t("Подтвердить", "Confirm")}</button>
          <button type="button" className="button outline" onClick={() => setModal(null)}>{t("Отмена", "Cancel")}</button></div>
      </div>}
    </Dialog>}
  </section>;
}

function Moderation() {
  const { db, t } = useOrbita();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string>();
  const normalized = query.trim().toLocaleLowerCase(db.language);
  const accounts = db.accounts.filter(account => `${account.name} @${account.telegram}`.toLocaleLowerCase(db.language).includes(normalized));
  const target = db.accounts.find(account => account.id === selected);
  return <section className="admin-panel">
    <header className="admin-row"><h2>{t("Пользователи и модерация", "Users and moderation")}</h2>
      <label className="people-search"><Search size={17} aria-hidden /><input type="search" value={query}
        onChange={event => setQuery(event.target.value)} aria-label={t("Поиск пользователей", "Search users")} placeholder={t("Имя или @ник", "Name or @handle")} /></label>
    </header>
    <ul className="moderation-list">{accounts.map(account => <li key={account.id}>
      <Avatar profile={account} /><div><strong>{account.name}</strong><span className="hint">@{account.telegram}</span></div>
      <span className={account.blocked ? "status-pill blocked-pill" : "status-pill"}>
        {account.blocked ? t("Заблокирован", "Blocked") : accessLabel(accessOf(account), t)}</span>
      <button className="button outline" type="button" onClick={() => setSelected(account.id)}>{t("Управлять", "Manage")}</button>
    </li>)}</ul>
    {!accounts.length && <p className="hint">{t("Пользователей не нашли.", "No matching users.")}</p>}
    {target && <Dialog title={`@${target.telegram}`} close={() => setSelected(undefined)}>
      <AccountEditor key={target.id} target={target} close={() => setSelected(undefined)} />
    </Dialog>}
  </section>;
}

const accessLabel = (access: Access, t: (ru: string, en: string) => string) => ({
  member: t("Участник", "Member"), curator: t("Куратор", "Curator"), admin: t("Администратор", "Administrator"),
})[access];

function AccountEditor({ target, close }: { target: Account; close: () => void }) {
  const { user, t, mutate, flash } = useOrbita();
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    try {
      await mutate({ type: "moderate", user: target.id,
        name: String(form.get("name") ?? ""), telegram: String(form.get("telegram") ?? ""), bio: String(form.get("bio") ?? ""),
        access: form.get("access") as Access, blocked: form.get("blocked") === "on",
      });
      close();
      flash(t("Профиль обновлён.", "Profile updated."));
    } catch (failure) {
      const code = failure instanceof Error ? failure.message : "";
      setError(code === "last-admin" ? t("Нужен хотя бы один действующий администратор.", "At least one active administrator is required.")
        : code === "handle" ? t("Этот ник уже занят.", "That username is taken.")
          : t("Проверь имя и ник. Ник должен содержать от 5 до 32 латинских букв, цифр или подчёркиваний и начинаться с буквы.", "Check the name and handle. Use 5–32 letters, numbers or underscores, starting with a letter."));
    }
  }

  return <form className="form" onSubmit={save}>
    <label>{t("Имя", "Name")}<input name="name" required defaultValue={target.name} maxLength={42} /></label>
    <label>{t("Ник", "Username")}<input name="telegram" required defaultValue={`@${target.telegram}`} maxLength={33} /></label>
    <label>{t("Описание", "Bio")}<textarea name="bio" rows={3} defaultValue={target.bio} maxLength={300} /></label>
    <label>{t("Группа", "Access role")}<select name="access" defaultValue={accessOf(target)}>
      {ACCESS.map(access => <option key={access} value={access}>{accessLabel(access, t)}</option>)}
    </select></label>
    <label className="check-row danger"><input type="checkbox" name="blocked" defaultChecked={target.blocked} />{t("Блокировать доступ к аккаунту", "Block account access")}</label>
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" className="button primary">{t("Сохранить изменения", "Save changes")}</button>
  </form>;
}
