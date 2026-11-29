"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Check, Circle, ClipboardList, FolderPlus, Lock, LogOut, MessageCircle, Plus, Settings2, Users } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Avatar, ProfileName, RoleBanner } from "./profile";
import { TeamManagement } from "./team-management";
import { ImageSettings, type ProfileImages } from "./media";
import { EnrollmentHint, SeasonBanner } from "./season";
import { teamHref } from "@/lib/community";
import { Progress } from "./projects";
import { Dialog, useOrbita } from "./provider";
import { INTENTS, REGISTRATION_ROLES, ROLE_LABELS, ROLES, WEEKS, type Intent, type Role } from "@/lib/content";
import { accessOf, currentProjectCount, enrollmentOpen, memberProjects, projectMemberCount, projectTarget, publicURL, seasonById, PROJECT_LIMIT, TEAM_LIMIT, type Application, type Project } from "@/lib/store";

export function Dashboard() {
  const { db, user, ready, t, local, mutate, openAuth, flash, signOut } = useOrbita();
  const router = useRouter();
  const params = useSearchParams();
  const [modal, setModal] = useState<"create" | "profile" | null>(null);
  const [error, setError] = useState("");
  const [images, setImages] = useState<ProfileImages>({});
  const [mediaBusy, setMediaBusy] = useState(false);

  if (!ready) return <main className="wrap page-space"><p>{t("Открываем кабинет…", "Opening your dashboard…")}</p></main>;
  if (!user) return <main className="wrap page-space"><div className="preview-sheet">
    <p className="eyebrow">ORBITA</p><h1>{t("Мой кабинет", "My dashboard")}</h1>
    <p>{t("Войди, чтобы создать проект или продолжить работу.", "Sign in to start a project or pick up where you left off.")}</p>
    <div className="actions"><button className="button primary" type="button" onClick={() => openAuth()}>{t("Войти", "Sign in")}</button><button className="button outline" type="button" onClick={() => openAuth(true)}>{t("Создать профиль", "Create a profile")}</button></div>
  </div></main>;

  const account = user;
  const projects = memberProjects(db, account.id);
  const project = projects.find(item => item.id === params.get("project")) ?? projects.find(item => item.seasonId === db.season.id) ?? projects[0];
  const projectCount = currentProjectCount(db, account.id);
  const mayCreate = enrollmentOpen(db) && projectCount < PROJECT_LIMIT;
  const selectProject = (id: string) => router.replace(`/dashboard/?project=${encodeURIComponent(id)}`, { scroll: false });
  const outgoing = db.applications.filter(app => app.applicantId === account.id);
  const teamFirst = account.intent === "team";

  function open(next: "create" | "profile") {
    setError("");
    if (next === "profile") { setImages({ avatar: account.avatar, banner: account.banner }); setMediaBusy(false); }
    setModal(next);
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const summary = String(form.get("summary") ?? "").trim();
    const needs = form.get("needs") as Role | "";
    const details = String(form.get("details") ?? "").trim();
    const mvpInput = String(form.get("mvp") ?? "").trim();
    const mvp = mvpInput ? publicURL(mvpInput) : undefined;
    if (mvpInput && !mvp) {
      setError(t("Добавь ссылку на MVP в формате https:// или http://.", "Enter an HTTP or HTTPS link to your MVP."));
      return;
    }
    const track = form.get("track") === "open" ? "open" : "season";
    if (!name || !summary || (needs && !ROLES.includes(needs))) {
      setError(t("Введи название и коротко опиши идею.", "Add a name and a short description."));
      return;
    }
    try {
      const { id } = await mutate({ type: "createProject", name, summary, details, mvp: mvp ?? undefined,
        needs: needs || null, seasonId: db.season.id, track });
      setModal(null);
      if (id) selectProject(id);
      flash(t("Проект создан. Начни с проверки идеи на первой неделе.", "Project created. Start by validating your idea in week 1."));
    } catch {
      setError(t("Не удалось создать проект. Проверь, открыт ли сезон и есть ли место для нового проекта.", "Could not create the project. Check that the season is open and you have room for another project."));
    }
  }

  async function editProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mediaBusy) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const role = form.get("role") as Role;
    const intent = form.get("intent") as Intent;
    const telegram = String(form.get("telegram") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    const bio = String(form.get("bio") ?? "").trim();
    const skills = String(form.get("skills") ?? "").split(",").map(skill => skill.trim()).filter(Boolean).filter((skill, i, all) => all.indexOf(skill) === i).slice(0, 5);
    if (!name || !ROLES.includes(role) || !["idea", "team"].includes(intent)) {
      setError(t("Заполни имя, роль и статус.", "Enter your name, role, and status."));
      return;
    }
    try {
      await mutate({ type: "profile", name, telegram, role, intent, skills, city, bio,
        avatar: images.avatar === account.avatar ? undefined : images.avatar ?? null,
        banner: images.banner === account.banner ? undefined : images.banner ?? null,
      });
      setModal(null);
      flash(t("Профиль обновлён.", "Profile updated."));
    } catch {
      setError(t("Не удалось сохранить профиль. Проверь, свободен ли ник и есть ли связь с сервером.", "Could not save your profile. Check your connection and handle."));
    }
  }

  const status = (value: Application["state"]) => ({
    pending: t("На рассмотрении", "Pending"),
    accepted: t("Принят", "Accepted"),
    declined: t("Отклонён", "Declined"),
    removed: t("Участие завершено", "Membership ended"),
  })[value];

  return <main className="wrap page-space dashboard">
    <header className="dashboard-head">
      <div><p className="eyebrow">{t("Мой кабинет", "My dashboard")}</p><h1>{t("Привет,", "Hey,")} {account.name}!</h1>
        <p>{project ? t("Здесь твой проект, задания и отчёты.", "Here are your project, tasks, and reports.") : t("Выбери, над чем будешь работать эти 4 недели.", "Choose what you’ll work on for these four weeks.")}</p></div>
      <div className="dash-account">
        <Avatar profile={account} />
        <div><strong><ProfileName profile={account} /></strong><span>@{account.telegram}</span><span>{local(ROLE_LABELS[account.role])}</span></div>
        <button type="button" className="icon-button" onClick={() => open("profile")} aria-label={t("Изменить профиль", "Edit profile")}><Settings2 size={17} aria-hidden /></button>
        <button type="button" className="icon-button" onClick={async () => {
          try { await signOut(); router.push("/"); }
          catch { flash(t("Не удалось выйти. Проверь хранилище браузера.", "Could not sign out. Check your connection and handle.")); }
        }} aria-label={t("Выйти", "Sign out")} title={t("Выйти", "Sign out")}><LogOut size={17} aria-hidden /></button>
      </div>
    </header>

    <div className="dashboard-tools">
      <RoleBanner profile={account} />
      <Link className="button outline" href="/messages/"><MessageCircle size={17} aria-hidden />{t("Сообщения", "Messages")}</Link>
      {accessOf(account) === "admin" && <Link className="button outline" href="/admin/"><Settings2 size={17} aria-hidden />{t("Панель управления", "Control panel")}</Link>}
    </div>
    {projects.length > 0 && <section className="project-picker" aria-labelledby="my-projects">
      <div className="project-picker-heading"><div><h2 id="my-projects">{t("Мои проекты", "My projects")}</h2><span className="hint">{projectCount} / {PROJECT_LIMIT} · {local(db.season.name)}</span></div>
        <button type="button" className="button primary" disabled={!mayCreate} onClick={() => open("create")}><Plus size={17} aria-hidden />{t("Новый проект", "New project")}</button>
      </div>
      <div className="segments project-segments">{projects.map(item => <button key={item.id} type="button" aria-pressed={item.id === project?.id} onClick={() => selectProject(item.id)}>
        <span>{item.name}<small className="picker-season">{local(seasonById(db, item.seasonId)?.name ?? db.season.name)}</small></span><small>{item.reports.length}/4</small>
      </button>)}</div>
      {!enrollmentOpen(db) ? <EnrollmentHint /> : !mayCreate && <p className="hint">{t("В одном потоке можно вести до трёх проектов.", "You can work on up to three projects in a cohort.")}</p>}
    </section>}
    {project?.owner === account.id && <TeamManagement key={`team:${project.id}`} project={project} />}
    {project ? <ProjectWorkspace key={project.id} project={project} /> : <>
      <section className="start-panel" aria-labelledby="start-title">
        <div><p className="eyebrow">{t("Первый шаг", "First step")}</p><h2 id="start-title">{teamFirst ? t("Найди свою команду", "Find your team") : t("Добавь свой проект", "Add your project")}</h2>
          <p>{teamFirst ? t("Откликнись на открытую роль в проекте. Когда команда примет тебя, здесь появятся общие задания.", "Apply for an open role. Once the team accepts you, your shared tasks will appear here.")
            : t("Введи название и опиши идею. Как только сохранишь проект, откроется задание первой недели.", "Add a name and describe your idea. Save your project to unlock week 1.")}</p>
          <div className="actions">
            {teamFirst ? <Link href="/team/" className="button primary">{t("Найти проект для команды", "Browse open projects")}<ArrowRight size={17} aria-hidden /></Link> : <button type="button" className="button primary" disabled={!mayCreate} onClick={() => open("create")}>{t("Создать проект", "Create a project")}<FolderPlus size={17} aria-hidden /></button>}
            {teamFirst ? <button type="button" className="button outline" disabled={!mayCreate} onClick={() => open("create")}>{t("Создать свой проект", "Start my own project")}</button> : <Link href="/#projects" className="button outline">{t("Откликнуться в команду", "Apply to a team")}</Link>}
          </div>
        </div>
        <div className="start-next"><ClipboardList size={25} aria-hidden /><strong>{t("Что дальше?", "What happens next?")}</strong><p>{t("Неделя 1 · Проведи 10 опросов и сдай первый отчёт.", "Week 1 · Run 10 interviews and submit your first report.")}</p><Link className="text-link" href="/#how">{t("Посмотреть все задания", "See all assignments")}<ArrowUpRight size={15} aria-hidden /></Link></div>
      </section>
      <Link className="button outline portfolio-idle" href="/portfolio/"><BadgeCheck size={18} aria-hidden />{t("Мой сертификат / Портфолио", "My certificate / Portfolio")}</Link>
    </>}

    {!enrollmentOpen(db) && !projects.length && <EnrollmentHint />}
    {outgoing.length > 0 && <section className="applications" aria-labelledby="outgoing">
      <h2 id="outgoing">{t("Мои отклики и приглашения", "My applications and invitations")}</h2>
      {outgoing.map(app => {
        const target = projectTarget(db, app.projectId);
        return <article className="application-row" key={app.id}><div><h3>{target?.name ?? app.projectId}</h3><p>{app.invitation ? t("Приглашение в проект · ответь в сообщениях", "Project invitation · respond in Messages") : app.message}</p>
          {target && !("owner" in target) && <small>{t("Это демо-команда. Отклик можно увидеть здесь, а приём работает в проектах зарегистрированных участников.", "This is a sample team. Your application appears here. Participant-created projects can accept applicants.")}</small>}</div>
          <span className="status-pill">{status(app.state)}</span></article>;
      })}
    </section>}

    {modal === "create" && <Dialog title={t("Создать проект", "Create a project")} close={() => setModal(null)}>
      <form className="form" onSubmit={createProject}>
        {!enrollmentOpen(db) && <EnrollmentHint />}
        <SeasonBanner compact />
        <label>{t("Тема проекта", "Project theme")}<select name="track"><option value="season">{local(db.season.theme)}</option><option value="open">{t("Открытая тема", "Open topic")}</option></select></label>
        <label>{t("Название", "Project name")}<input name="name" required maxLength={48} autoFocus placeholder={t("Например, Campus Pantry", "e.g. Campus Pantry")} /></label>
        <label>{t("Что ты делаешь и для кого?", "What are you building, and for whom?")}<textarea name="summary" required maxLength={180} rows={3} /></label>
        <label>{t("Подробности идеи", "Idea details")}<textarea name="details" maxLength={1800} rows={3} placeholder={t("Необязательно", "Optional")} /></label>
        <label>{t("Ссылка на MVP", "MVP link")}<input type="url" name="mvp" maxLength={2048} placeholder="https://" /></label>
        <label>{t("Кого ищешь в команду?", "Who are you looking for?")}<select name="needs"><option value="">{t("Начинаю соло", "Starting solo")}</option>{ROLES.map(role => <option key={role} value={role}>{local(ROLE_LABELS[role])}</option>)}</select></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={!mayCreate}>{t("Создать и открыть первую неделю", "Create project and open week 1")}<ArrowRight size={17} aria-hidden /></button>
      </form>
    </Dialog>}

    {modal === "profile" && <Dialog title={t("Изменить профиль", "Edit profile")} close={() => { if (!mediaBusy) setModal(null); }}>
      <form className="form" onSubmit={editProfile}>
        <ImageSettings images={images} update={(field, url) => setImages(old => ({ ...old, [field]: url }))} busy={mediaBusy} setBusy={setMediaBusy} />
        <label>{t("Имя", "Name")}<input name="name" required maxLength={42} defaultValue={account.name} /></label>
        <label>{t("Твоя роль", "Your role")}<select name="role" defaultValue={account.role}>{ROLES.map(role => <option key={role} value={role}>{local(REGISTRATION_ROLES[role])}</option>)}</select></label>
        <label>{t("Статус", "Status")}<select name="intent" defaultValue={account.intent}>{(["idea", "team"] as const).map(intent => <option key={intent} value={intent}>{local(INTENTS[intent])}</option>)}</select></label>
        <div className="form-grid">
          <label>{t("Город", "City")}<input name="city" maxLength={48} defaultValue={account.city} /></label>
          <label>{t("Ник", "Handle")}<input name="telegram" maxLength={33} required defaultValue={`@${account.telegram}`} /></label>
        </div>
        <label>{t("О себе", "About me")}<textarea name="bio" rows={3} maxLength={300} defaultValue={account.bio} /></label>
        <label>{t("Навыки через запятую", "Skills, separated by commas")}<input name="skills" maxLength={120} defaultValue={account.skills?.join(", ") ?? ""} placeholder="Figma, Next.js, Research" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={mediaBusy}>{t("Сохранить профиль", "Save profile")}</button>
      </form>
    </Dialog>}
  </main>;
}

function ProjectWorkspace({ project }: { project: Project }) {
  const { db, user, t, local, mutate, flash } = useOrbita();
  const done = project.reports.length;
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState("");
  const [selected, setSelected] = useState(done === 4 ? 3 : done);
  const [error, setError] = useState("");
  const week = WEEKS[selected];
  const report = project.reports[selected];
  const checklistKey = `${project.id}:${selected}`;
  const checked = db.checks[checklistKey] ?? [];
  const members = projectMemberCount(db, project.id);

  async function editProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = String(form.get("details") ?? "").trim();
    const raw = String(form.get("mvp") ?? "").trim();
    const mvp = raw ? publicURL(raw) : undefined;
    if (raw && !mvp) {
      setEditError(t("Введи ссылку на MVP в формате https:// или http://.", "Enter an HTTP or HTTPS link to your MVP."));
      return;
    }
    try {
      await mutate({ type: "editProject", project: project.id, details, mvp: mvp ?? undefined });
      setEditing(false);
      flash(t("Страница проекта обновлена.", "Project details updated."));
    } catch {
      setEditError(t("Не удалось сохранить страницу проекта.", "Could not save the project details."));
    }
  }

  async function toggle(index: number) {
    try {
      await mutate({ type: "checklist", project: project.id, week: selected, index, checked: !checked.includes(index) });
    } catch {
      flash(t("Не удалось обновить список задач.", "Could not update the checklist."));
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    const url = publicURL(String(form.get("url") ?? ""));
    const summary = String(form.get("summary") ?? "").trim();
    if (!url || !summary) {
      setError(t("Добавь ссылку, которая начинается с https:// или http://, и опиши, что сделал.", "Add a link starting with https:// or http:// and describe what you did."));
      return;
    }
    try {
      await mutate({ type: "report", project: project.id, week: selected, summary, url });
      setError("");
      setSelected(Math.min(3, selected + 1));
      flash(selected === 3 ? t("Все недели пройдены. Твой кейс готов!", "All four weeks are done. Your case study is ready!") : t("Отчёт принят. Прогресс проекта обновлён.", "Report submitted. Your project’s progress is updated."));
    } catch {
      setError(t("Не удалось сдать отчёт. Возможно, команда уже сдала его в другой вкладке.", "Could not submit the report. Your team may have already submitted it in another tab."));
    }
  }

  return <>
    <section className="workspace-project" aria-label={t("Мой проект", "My project")}>
      <div><p className="eyebrow">{t("Мой проект", "My project")} · {local(seasonById(db, project.seasonId)?.name ?? db.season.name)}</p><h2>{project.name}</h2><p>{project.summary}</p>
        <div className="team-size"><Link className="text-link" href={`/project/?id=${project.id}`}>{t("Страница проекта", "Project page")}</Link>
          {project.owner === user?.id && <button type="button" className="text-link" onClick={() => { setEditError(""); setEditing(true); }}>{t("Изменить описание и MVP", "Edit details and MVP")}</button>}</div>
        <div className="team-size"><Users size={16} aria-hidden />{members} / {TEAM_LIMIT} {t("в команде", "team members")} · <Link className="text-link" href={teamHref(project.id)}>{t("Чат команды", "Team chat")}</Link></div></div>
      <div className="workspace-progress"><strong>{done}<small> / 4</small></strong><span>{t("Отчётов сдано", "Reports submitted")}</span><Progress value={done} label={t("Прогресс проекта", "Project progress")} /></div>
      <Link className="button outline" href={`/portfolio/?project=${project.id}`}><BadgeCheck size={18} aria-hidden />{t("Мой сертификат / Портфолио", "My certificate / Portfolio")}</Link>
    </section>
    {editing && <Dialog title={t("Изменить описание и MVP", "Edit details and MVP")} close={() => setEditing(false)}>
      <form className="form" onSubmit={editProject}>
        <label>{t("Подробности идеи", "Idea details")}<textarea name="details" maxLength={1800} rows={4} defaultValue={project.details ?? ""} /></label>
        <label>{t("Ссылка на MVP", "MVP link")}<input type="url" name="mvp" maxLength={2048} defaultValue={project.mvp ?? ""} placeholder="https://" /></label>
        {editError && <p className="error" role="alert">{editError}</p>}
        <button type="submit" className="button primary">{t("Сохранить проект", "Save project")}</button>
      </form>
    </Dialog>}
    {!!db.feedback[project.id]?.length && <section className="applications" aria-label={t("Отзывы кураторов", "Curator feedback")}>
      <h2>{t("Отзывы кураторов", "Curator feedback")}</h2>
      {db.feedback[project.id].map((item, index) => {
        const author = db.accounts.find(account => account.id === item.author);
        return <div className="curator-feedback" key={index}>{author && <ProfileName profile={author} />}<p>{item.body}</p></div>;
      })}
    </section>}
    <div className="tracker-layout">
      <section className="tracker" aria-labelledby="tracker-title">
        <h2 id="tracker-title">{t("Трекер 4 недель", "Four-week tracker")}</h2>
        <ol>
          {WEEKS.map((item, i) => <li key={i}><button type="button" disabled={i > done} aria-pressed={selected === i} onClick={() => { setSelected(i); setError(""); }}>
            <span className="tracker-number">{i + 1}</span><span><small>{t(`Неделя ${i + 1}`, `Week ${i + 1}`)}</small>{local(item.title)}</span>
            {i < done ? <Check size={18} aria-label={t("Сдано", "Submitted")} /> : i > done ? <Lock size={16} aria-label={t("Закрыто", "Locked")} /> : <Circle size={17} aria-hidden />}
          </button></li>)}
        </ol>
      </section>
      <section className="report-panel" aria-labelledby="week-title">
        <p className="eyebrow">{t(`Неделя ${selected + 1} из 4`, `Week ${selected + 1} of 4`)}</p>
        <h2 id="week-title">{local(week.title)}</h2><p>{local(week.task)}</p>
        <fieldset className="checklist"><legend>{t("Что сделать", "Your checklist")}</legend>
          {week.checks.map((item, i) => <label key={i}><input type="checkbox" checked={checked.includes(i)} onChange={() => toggle(i)} />{local(item)}</label>)}
        </fieldset>
        {report ? <article className="submitted">
          <strong><Check size={17} aria-hidden />{t("Отчёт сдан", "Report submitted")}</strong><p>{report.summary}</p>
          <a className="text-link" href={report.url} target="_blank" rel="noreferrer">{t("Открыть отчёт", "Open report")}<ArrowUpRight size={16} aria-hidden /></a>
        </article> : <form key={selected} className="form report-form" onSubmit={submitReport}>
          <h3>{t("Сдать отчёт", "Submit your report")}</h3>
          <p className="hint">{local(week.proof)}</p>
          <label>{t("Ссылка на сайт, прототип или документ", "Site, prototype, or document link")}<input required type="url" name="url" maxLength={2048} placeholder="https://" /></label>
          <label>{t("Что сделано за неделю?", "What did you do this week?")}<textarea required name="summary" maxLength={500} rows={4} placeholder={t("Коротко расскажи о результате.", "Briefly describe the outcome.")} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button primary" type="submit">{t("Сдать отчёт недели", "Submit weekly report")}<ArrowRight size={17} aria-hidden /></button>
        </form>}
      </section>
    </div>
  </>;
}
