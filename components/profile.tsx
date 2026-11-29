"use client";

import { Crown, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { ROLE_LABELS, SEED } from "@/lib/content";
import { directory, messageHref, SAMPLE_OWNERS } from "@/lib/community";
import { seedSeason } from "@/lib/seasons";
import { accessOf, initials, memberProjects, seasonById, type Profile } from "@/lib/store";
import { useOrbita } from "./provider";

export function Avatar({ profile, className = "" }: { profile: Pick<Profile, "name" | "avatar">; className?: string }) {
  return <span className={`avatar ${className}`} aria-hidden>{profile.avatar ? <img src={profile.avatar} alt="" /> : initials(profile.name)}</span>;
}

export function RoleIcon({ profile, size = 15 }: { profile: Profile; size?: number }) {
  const access = accessOf(profile);
  if (access === "admin") return <Crown size={size} aria-hidden />;
  if (access === "curator") return <ShieldCheck size={size} aria-hidden />;
  return null;
}

export function ProfileName({ profile }: { profile: Profile }) {
  const { showProfile } = useOrbita();
  return <button type="button" className={`role-name ${accessOf(profile)}`} onClick={() => showProfile(profile.id)}>
    {profile.name}<RoleIcon profile={profile} />
  </button>;
}

export function RoleBanner({ profile }: { profile: Profile }) {
  const { t, local } = useOrbita();
  const access = accessOf(profile);
  const title = {
    member: t("Участник потока", "Cohort member"),
    curator: t("Куратор ORBITA", "ORBITA curator"),
    admin: t("Администратор платформы", "Platform administrator"),
  }[access];
  return <div className={`role-banner ${access}`}>
    <strong><RoleIcon profile={profile} size={17} />{title}</strong>
    <span>{access === "curator" ? t("Проверяет проекты и помогает командам", "Reviews projects and helps teams")
      : access === "admin" ? t("Управление сезоном", "Season management") : local(ROLE_LABELS[profile.role])}</span>
    {access !== "member" && <small>{local(ROLE_LABELS[profile.role])}</small>}
  </div>;
}

export function PublicProfile({ id, close }: { id: string; close: () => void }) {
  const { db, user, t, local, openAuth } = useOrbita();
  const router = useRouter();
  const profile = directory(db, local).find(person => person.id === id);
  if (!profile) return <p>{t("Профиль не найден.", "Profile not found.")}</p>;
  const projects = profile.sample
    ? SEED.filter(item => `demo:${SAMPLE_OWNERS[item.id]}` === id && seasonById(db, seedSeason(item.id))).map(item => ({ id: item.id, name: item.name, progress: item.weeks }))
    : memberProjects(db, id).map(item => ({ id: item.id, name: item.name, progress: item.reports.length }));

  return <div className="public-profile">
    <div className="profile-cover">{profile.banner && <img src={profile.banner} alt="" />}</div>
    <div className="public-profile-head">
      <Avatar profile={profile} className="large-avatar" />
      <div><p className={`public-name role-name ${accessOf(profile)}`}>{profile.name}<RoleIcon profile={profile} size={21} /></p><span className="hint">@{profile.telegram}</span></div>
    </div>
    <RoleBanner profile={profile} />
    <div className="profile-about">
      <strong>{t("О себе", "About")}</strong>
      <p>{profile.bio || t("Участник ещё не добавил описание.", "This participant hasn’t added a bio yet.")}</p>
      <p className="profile-city"><MapPin size={15} aria-hidden />{profile.city || t("Город не указан", "City not set")}</p>
      {!!profile.skills?.length && <ul className="skills">{profile.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
    </div>
    <section aria-label={t("Проекты и прогресс", "Projects and progress")}>
      <strong>{t("Проекты и прогресс", "Projects and progress")}</strong>
      {projects.length ? <ul className="profile-projects">{projects.map(item => <li key={item.id}>
        <a className="text-link" href={`/project/?id=${encodeURIComponent(item.id)}`} onClick={close}>{item.name}</a><span className="profile-weeks">
          <meter min={0} max={4} value={item.progress} aria-label={t("Пройдено недель", "Weeks completed")} />{item.progress}/4
        </span>
      </li>)}</ul> : <p className="hint">{t("Пока без проектов.", "No projects yet.")}</p>}
    </section>
    {id !== user?.id && <button className="button primary" type="button" onClick={() => {
      const path = messageHref(profile.telegram);
      close();
      if (user) router.push(path);
      else openAuth(false, path);
    }}><MessageCircle size={17} aria-hidden />{t("Написать сообщение", "Send a message")}</button>}
    {profile.sample && <small className="hint">{t("Демонстрационный профиль", "Demo profile")}</small>}
  </div>;
}
