"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Crown, Heart, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { directory, SAMPLE_OWNERS } from "@/lib/community";
import { applicationPosition, isCurrentApplication } from "@/lib/collaboration";
import { PositionOptions } from "./team-management";
import { ROLE_LABELS, SEED, WEEKS, type Role } from "@/lib/content";
import { seasonDate, seedSeason, STATUS_LABELS, type Season } from "@/lib/seasons";
import { accessOf, allSeasons, canRecruit, currentProjectCount, isMember, initials, projectMemberCount, recruits, PROJECT_LIMIT, TEAM_LIMIT, POSITION_LABELS, positionFor, type Position, type Project } from "@/lib/store";
import { Avatar, ProfileName } from "./profile";
import { Dialog, useOrbita } from "./provider";

type Context = ReturnType<typeof useOrbita>;
const DEMO_TEAMS: Record<string, number[]> = {
  loopnote: [4], kinetic: [1, 2], "second-serve": [4, 0], "pocket-lab": [3],
  "quiet-hours": [5], "shelf-club": [0], lineup: [4], fieldwork: [1], "transit-zine": [4],
};

type Card = {
  id: string; name: string; summary: string; details: string; category: string;
  seasonId: string; needs: Role | null; weeks: number; votes: number; tone: number;
  owner: string; members: string[]; actual?: Project; mvp?: string;
};

function projectCards({ db, local, t }: Context): Card[] {
  return [
    ...SEED.map(project => ({
      id: project.id, name: project.name, summary: local(project.summary), details: local(project.example), category: local(project.category),
      seasonId: seedSeason(project.id), needs: project.needs, weeks: project.weeks, baseVotes: project.votes, tone: project.tone,
      owner: `demo:${SAMPLE_OWNERS[project.id]}`, members: (DEMO_TEAMS[project.id] ?? []).map(id => `demo:${id}`),
      actual: undefined, mvp: project.weeks >= 2 ? `/project/?id=${project.id}&view=demo` : undefined,
    })),
    ...db.projects.map(project => ({
      id: project.id, name: project.name, summary: project.summary, details: project.details?.trim() || project.summary,
      category: project.track === "open" ? t("Открытая тема", "Open topic") : t("Тема потока", "Cohort theme"),
      seasonId: project.seasonId, needs: project.needs, weeks: project.reports.length, baseVotes: 0, tone: 0, owner: project.owner,
      actual: project, mvp: project.mvp || project.reports[1]?.url,
      members: db.applications.filter(app => app.projectId === project.id && app.state === "accepted").map(app => app.applicantId),
    })),
  ].map(card => ({ ...card, votes: card.baseVotes + (db.votes[card.id]?.length ?? 0) }));
}


export function Progress({ value, label }: { value: number; label: string }) {
  return <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={4} aria-valuenow={value}>
    {[1, 2, 3, 4].map(step => <span key={step} className={step <= value ? "complete" : undefined} />)}
  </div>;
}

function VoteButton({ card }: { card: Card }) {
  const { db, ready, user, t, mutate, openAuth, flash } = useOrbita();
  const voted = Boolean(user && db.votes[card.id]?.includes(user.id));

  async function vote() {
    if (!user) { openAuth(); return; }
    try {
      await mutate({ type: "vote", project: card.id });
    } catch {
      flash(t("Не удалось сохранить голос.", "Could not save the vote."));
    }
  }

  return <button type="button" className="vote" disabled={!ready} aria-pressed={voted}
    aria-label={t(`Поддержать проект ${card.name}`, `Support ${card.name}`)} onClick={vote}>
    <Heart size={16} fill={voted ? "currentColor" : "none"} aria-hidden /><span>{t("Поддержать", "Support")}</span>{card.votes}
  </button>;
}

function SeasonMeta({ season }: { season: Season }) {
  const { db, t, local } = useOrbita();
  return <div className="season-group-head">
    <div><h3>{local(season.name)}</h3><p>{local(season.theme)}</p></div>
    <div><span className="status-pill">{local(STATUS_LABELS[season.status])}</span>
      <span className="hint">{seasonDate(season.start, db.language)} – {seasonDate(season.finale, db.language)}</span>
      {season.id === db.season.id && <span className="current-marker">{t("Текущий", "Current")}</span>}</div>
  </div>;
}

export function SeasonProjects() {
  const context = useOrbita();
  const { db, t, local, user, openAuth } = context;
  const [filter, setFilter] = useState("current");
  const [selected, setSelected] = useState<{ id: string; apply?: boolean } | null>(null);
  const cards = projectCards(context);
  const people = directory(db, local);
  const seasons = allSeasons(db);
  const visible = seasons.filter(season => filter === "all" || (filter === "current" && db.season.id === "none") || season.id === (filter === "current" ? db.season.id : filter));
  const selectedCard = cards.find(card => card.id === selected?.id);
  const selectedSeason = seasons.find(season => season.id === selectedCard?.seasonId);

  return <section className="section projects-section" id="projects">
    <header className="section-heading">
      <p className="eyebrow">{t("Рейтинг по потокам", "Rankings by cohort")}</p>
      <h2>{t("Проекты сезона", "Season projects")}</h2>
      <p>{t("В каждом потоке место определяют сданные отчёты. При равном прогрессе решают голоса.", "Each cohort ranks projects by submitted reports. Votes break ties.")}</p>
    </header>
    <div className="segments season-filters" aria-label={t("Выбрать сезон", "Select a season")}>
      <button type="button" aria-pressed={filter === "all" || (filter === "current" && db.season.id === "none")} onClick={() => setFilter("all")}>{t("Все сезоны", "All seasons")}</button>
      {seasons.map(season => <button type="button" key={season.id}
        aria-pressed={filter === (season.id === db.season.id ? "current" : season.id)}
        onClick={() => setFilter(season.id === db.season.id ? "current" : season.id)}>
        {local(season.name)} <small>· {local(STATUS_LABELS[season.status])}</small>
      </button>)}
    </div>
    {visible.map(season => {
      const entries = cards.filter(card => card.seasonId === season.id)
        .sort((a, b) => b.weeks - a.weeks || b.votes - a.votes || a.name.localeCompare(b.name, db.language));
      return <section key={season.id} className="season-group" aria-label={local(season.name)}>
        <SeasonMeta season={season} />
        {entries.length ? <motion.div className="projects-grid" layout>
          {entries.map((card, rank) => {
            const owner = people.find(person => person.id === card.owner);
            const progress = t(`Недели: ${card.weeks}/4`, `Weeks: ${card.weeks}/4`);
            return <motion.article key={card.id} layout="position" className="project-card detail-tile">
              <button className="tile-hit" type="button" aria-label={t(`Открыть проект ${card.name}`, `Open project ${card.name}`)} onClick={() => setSelected({ id: card.id })} />
              <div className="project-top"><span className={`project-icon tone-${card.tone}`} aria-hidden>{initials(card.name)}</span><span className="position">#{String(rank + 1).padStart(2, "0")}</span></div>
              <p className="category">{card.category}</p><h3>{card.name}</h3>
              {owner && <div className="project-owner"><Crown size={14} aria-hidden /><ProfileName profile={owner} /></div>}
              <p className="project-desc">{card.summary}</p>
              <div className="project-track"><span>{progress}</span><Progress value={card.weeks} label={progress} /></div>
              <div className="project-actions">{canApply(db, card, user?.id) && <button type="button" className="text-link card-join" onClick={() => {
                if (user) setSelected({ id: card.id, apply: true });
                else openAuth(true, `/project/?id=${card.id}&apply=1`);
              }}>{t("Подать заявку в команду", "Apply to join the team")}</button>}<span className="card-open">{t("О проекте", "Project details")} <ArrowUpRight size={14} aria-hidden /></span><VoteButton card={card} /></div>
            </motion.article>;
          })}
        </motion.div> : <p className="hint">{t("В этом потоке пока нет проектов.", "This cohort has no projects yet.")}</p>}
      </section>;
    })}
    {selectedCard && selectedSeason && <Dialog variant="project" title={selectedCard.name} close={() => setSelected(null)}>
      <ProjectDetail card={selectedCard} season={selectedSeason} initialApply={selected?.apply} close={() => setSelected(null)} />
    </Dialog>}
  </section>;
}

function canApply(db: Context["db"], card: Card, user?: string) {
  return Boolean(card.actual && recruits(card.actual) && !db.accounts.some(account => account.id === card.owner && account.blocked) && canRecruit(db, card.seasonId) &&
    (card.actual ? projectMemberCount(db, card.id) : card.members.length + 1) < TEAM_LIMIT &&
    (!user || (currentProjectCount(db, user) < PROJECT_LIMIT && card.owner !== user &&
      !db.applications.some(app => app.projectId === card.id && app.applicantId === user && isCurrentApplication(app)))));
}

function ProjectDetail({ card, season, close, initialApply }: { card: Card; season: Season; close?: () => void; initialApply?: boolean }) {
  const { db, ready, user, t, local, mutate, flash, openAuth } = useOrbita();
  const [formMode, setFormMode] = useState<"apply" | "review" | null>(initialApply && user && canApply(db, card, user.id) ? "apply" : null);
  const [error, setError] = useState("");
  const people = directory(db, local);
  const roster = [card.owner, ...new Set(card.members)].flatMap(id => {
    const person = people.find(item => item.id === id);
    return person ? [person] : [];
  });
  const membership = user && card.actual && isMember(db, card.actual, user.id);
  const hasApplication = user && db.applications.some(app => app.projectId === card.id && app.applicantId === user.id && app.state === "pending");
  const progress = t(`Пройдено ${card.weeks} из 4 недель`, `${card.weeks} of 4 weeks completed`);
  const date = new Intl.DateTimeFormat(db.language === "ru" ? "ru-RU" : "en-GB", { dateStyle: "medium" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !formMode) return;
    const form = new FormData(event.currentTarget);
    const body = String(form.get("body") ?? "").trim();
    const position = form.get("position") as Position;
    if (!body) { setError(t("Добавь короткий текст.", "Add a short message.")); return; }
    try {
      await mutate(formMode === "review" ? { type: "feedback", project: card.id, message: body }
        : { type: "apply", project: card.id, message: body, position });
      flash(formMode === "apply" ? t("Заявка отправлена.", "Application sent.") : t("Отзыв отправлен команде.", "Feedback sent to the team."));
      setFormMode(null);
      setError("");
    } catch {
      setError(t("Не удалось сохранить. Проверь доступность проекта и попробуй ещё раз.", "Could not save. Check whether the project is available and try again."));
    }
  }

  return <div className="project-detail">
    <SeasonMeta season={season} />
    <p className="detail-summary">{card.summary}</p>
    {card.details !== card.summary && <p className="detail-description">{card.details}</p>}
    <div className="actions">
      <VoteButton card={card} />
      {card.mvp && (card.actual ? <a href={card.mvp} target="_blank" rel="noreferrer" className="button outline">{t("Открыть MVP", "Open MVP")}<ArrowUpRight size={16} aria-hidden /></a>
        : <Link href={card.mvp} onClick={close} className="button outline">{t("Посмотреть демо", "View demo")}<ArrowUpRight size={16} aria-hidden /></Link>)}
      {membership ? <Link href={`/dashboard/?project=${card.id}`} onClick={close} className="button primary">{t("Открыть в кабинете", "Open in dashboard")}</Link>
        : hasApplication ? <Link href="/dashboard/" className="button outline" onClick={close}>{t("Заявка отправлена", "Application sent")}</Link>
        : formMode !== "apply" && canApply(db, card, user?.id) && <button type="button" className="button primary" disabled={!ready} onClick={() => {
          if (!user) { close?.(); openAuth(true, `/project/?id=${card.id}`); return; }
          setError(""); setFormMode("apply");
        }}>{t("Подать заявку в команду", "Apply to join the team")}</button>}
      {user && accessOf(user) !== "member" && card.actual && !membership &&
        <button type="button" className="button outline" onClick={() => { setError(""); setFormMode("review"); }}>{t("Оставить отзыв", "Review project")}</button>}
    </div>

    {formMode && <form className="form detail-form" onSubmit={submit} key={formMode}>
      {formMode === "apply" && <label>{t("Желаемая должность", "Preferred position")}<select name="position" defaultValue={positionFor(card.needs ?? user?.role)}><PositionOptions /></select></label>}
      <label>{formMode === "apply" ? t("Чем можешь помочь команде?", "How can you help the team?") : t("Совет для команды", "Feedback for the team")}
        <textarea name="body" required maxLength={formMode === "apply" ? 220 : 600} rows={3} autoFocus />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions"><button className="button primary" type="submit">{formMode === "apply" ? t("Отправить заявку", "Send application") : t("Отправить отзыв", "Send feedback")}</button>
        <button className="button outline" type="button" onClick={() => setFormMode(null)}>{t("Отмена", "Cancel")}</button></div>
    </form>}

    <section aria-label={t("Команда проекта", "Project team")}>
      <h3>{t("Команда проекта", "Project team")}</h3>
      <p className="hint"><Users size={15} aria-hidden /> {roster.length}/{TEAM_LIMIT} {t("участников", "members")}
        {(card.actual ? recruits(card.actual) : card.needs) && canRecruit(db, season.id) && roster.length < TEAM_LIMIT
          ? card.needs ? ` · ${t("Ищут:", "Seeking:")} ${local(ROLE_LABELS[card.needs])}` : ` · ${t("Команда принимает заявки", "Team applications are open")}` : ""}</p>
      <ul className="roster">{roster.map((person, index) => <li key={person.id}>
        <Avatar profile={person} />
        <div><ProfileName profile={person} /><small>{(() => {
          const membership = db.applications.find(app => app.projectId === card.id && app.applicantId === person.id && app.state === "accepted");
          return membership ? local(POSITION_LABELS[applicationPosition(db, membership)]) : local(ROLE_LABELS[person.role]);
        })()}</small></div>
        {index === 0 && <span className="founder-badge"><Crown size={15} aria-hidden />{t("Основатель", "Founder")}</span>}
      </li>)}</ul>
    </section>

    <section aria-label={progress}>
      <h3>{t("Прогресс и отчёты", "Progress and reports")}</h3>
      <p className="hint">{progress}</p><Progress value={card.weeks} label={progress} />
      <ol className="report-history">{WEEKS.map((week, i) => {
        const report = card.actual?.reports[i];
        return <li key={i}>
          <div><strong>{i + 1}. {local(week.title)}</strong><span className="status-pill">{i < card.weeks ? t("Сдано", "Submitted") : t("Впереди", "Upcoming")}</span></div>
          {report ? <><p>{report.summary}</p><a className="text-link" href={report.url} target="_blank" rel="noreferrer">{t("Открыть отчёт", "Open report")} · {date.format(report.date)}</a></>
            : i < card.weeks && <p className="hint">{t("Демо-отчёт", "Sample report")} · {local(week.task)}</p>}
        </li>;
      })}</ol>
    </section>
  </div>;
}

export function ProjectPage() {
  const context = useOrbita();
  const { db, ready, t, local } = context;
  const params = useSearchParams();
  const id = params.get("id");
  const card = projectCards(context).find(item => item.id === id);
  const season = allSeasons(db).find(item => item.id === card?.seasonId);
  const demo = params.get("view") === "demo" && card && !card.actual;
  return <main className="wrap page-space">
    <Link className="text-link back" href="/#projects"><ArrowLeft size={17} aria-hidden />{t("К проектам сезона", "Back to season projects")}</Link>
    {card && season ? <article className="project-page-card">
      <p className="eyebrow">{demo ? t("Демо проекта", "Project demo") : local(season.name)}</p><h1>{card.name}</h1>
      {demo ? <><p>{card.summary}</p><ol className="project-demo-steps">{card.details.split(" → ").map(step => <li key={step}>{step}</li>)}</ol>
        <Link className="text-link" href={`/project/?id=${card.id}`}>{t("К описанию проекта", "Back to project details")}</Link></>
        : <ProjectDetail key={card.id + ":" + (context.user?.id ?? "")} card={card} season={season} initialApply={params.get("apply") === "1"} />}
    </article> : <p>{ready ? t("Проект не найден.", "Project not found.") : t("Загружаем проект…", "Loading project…")}</p>}
  </main>;
}
