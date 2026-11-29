"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle, Search, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { directory, messageHref } from "@/lib/community";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/content";
import { canRecruit, projectMemberCount, recruits, TEAM_LIMIT } from "@/lib/store";
import { Avatar, RoleIcon } from "./profile";
import { useOrbita } from "./provider";

const COLLECTING_DEMOS = new Set(["demo:0", "demo:1", "demo:2"]);

export function TeamDirectory() {
  const { db, t, local, user, openAuth, showProfile } = useOrbita();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [status, setStatus] = useState<"all" | "seeking" | "collecting">("all");
  const query = search.trim().toLocaleLowerCase(db.language);
  const people = directory(db, local).map(person => ({
    ...person,
    status: COLLECTING_DEMOS.has(person.id) || db.projects.some(project => project.owner === person.id && recruits(project) &&
      canRecruit(db, project.seasonId) && projectMemberCount(db, project.id) < TEAM_LIMIT)
      ? "collecting" as const : person.intent === "team" ? "seeking" as const : "building" as const,
  })).filter(person => (role === "all" || role === person.role) && (status === "all" || status === person.status) &&
    query.split(/\s+/).every(word => [person.name, person.telegram, ...(person.skills ?? [])].join(" ").toLocaleLowerCase(db.language).includes(word)));
  const statusLabel = {
    seeking: t("Ищет команду", "Looking for a team"),
    collecting: t("Собирает команду", "Recruiting a team"),
    building: t("Работает над идеей", "Working on an idea"),
  };

  return <motion.main className="wrap page-space team-space" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .24, ease: "easeOut" }}>
    <header className="team-intro">
      <span className="season-icon"><Users size={22} aria-hidden /></span>
      <div><p className="eyebrow">{t("Каталог участников", "Participant directory")}</p>
        <h1>{t("Найти команду", "Find a team")}</h1>
        <p>{t("Найди человека по имени или навыкам. Открой профиль, чтобы посмотреть его проекты и начать разговор.", "Search by name or skills. Open a participant’s profile to see their projects and start a conversation.")}</p></div>
    </header>
    <div className="team-controls">
      <label className="people-search"><Search size={18} aria-hidden />
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          aria-label={t("Поиск по имени или навыкам", "Search by name or skills")} placeholder={t("Имя, @ник или навык", "Name, @handle, or skill")} />
      </label>
      <div className="segments team-filters" aria-label={t("Фильтр по ролям", "Role filter")}>
        {(["all", ...ROLES] as const).map(item => <button type="button" key={item} aria-pressed={role === item} onClick={() => setRole(item)}>
          {item === "all" ? t("Все", "All") : item === "design" ? t("Дизайн / TikTok", "Design / TikTok") :
            item === "business" ? t("Бизнес / Продажи", "Business / Sales") : local(ROLE_LABELS[item])}
        </button>)}
      </div>
      <div className="segments team-filters" aria-label={t("Фильтр по статусу", "Status filter")}>
        {(["all", "seeking", "collecting"] as const).map(item => <button type="button" key={item} aria-pressed={status === item} onClick={() => setStatus(item)}>
          {item === "all" ? t("Все статусы", "All statuses") : statusLabel[item]}
        </button>)}
      </div>
    </div>
    <p className="hint directory-result" aria-live="polite">{t(`Найдено: ${people.length}`, `Matches: ${people.length}`)}</p>
    <div className="people-grid">
      {people.map(person => <article className="person-card detail-tile" key={person.id}>
        <button className="tile-hit" type="button" aria-label={t(`Открыть профиль ${person.name}`, `Open ${person.name}’s profile`)} onClick={() => showProfile(person.id)} />
        <div className="person-top"><Avatar profile={person} /><span className="status-pill">{statusLabel[person.status]}</span></div>
        <h2 className="directory-name">{person.name}<RoleIcon profile={person} /></h2>
        <p className="hint">@{person.telegram}{person.city ? ` · ${person.city}` : ""}</p>
        <p className="category">{local(ROLE_LABELS[person.role])}</p>
        {person.bio && <p>{person.bio}</p>}
        {!!person.skills?.length && <ul className="skills">{person.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
        <div className="directory-actions">
          {person.sample && <span className="hint">{t("Демо-анкета", "Demo profile")}</span>}
          {person.id !== user?.id && (user
            ? <Link className="button outline" href={messageHref(person.telegram)}><MessageCircle size={16} aria-hidden />{t("Написать", "Message")}</Link>
            : <button className="button outline" type="button" onClick={() => openAuth(false, messageHref(person.telegram))}>{t("Написать", "Message")}<ArrowUpRight size={16} aria-hidden /></button>)}
        </div>
      </article>)}
    </div>
    {!people.length && <p className="empty-directory">{t("Никого не нашли. Попробуй убрать фильтр или сократить запрос.", "No matches. Try clearing a filter or shortening your search.")}</p>}
  </motion.main>;
}
