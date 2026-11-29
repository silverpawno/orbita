"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Orbit, Users } from "lucide-react";
import { useState } from "react";
import { Dialog, useOrbita } from "./provider";
import { SeasonBanner, SeasonEditor } from "./season";
import { SeasonProjects } from "./projects";
import { Announcement } from "./news";
import { hasSeason } from "@/lib/store";
import { WEEKS } from "@/lib/content";
import { seasonDate } from "@/lib/seasons";

export function Home() {
  const { db, t, local, user, ready, openAuth } = useOrbita();
  const [editSeason, setEditSeason] = useState(false);
  return <main className="wrap home-main">
    <Announcement />
    <SeasonBanner edit={() => setEditSeason(true)} />
    {editSeason && <Dialog title={t("Настроить сезон", "Manage season")} close={() => setEditSeason(false)}><SeasonEditor close={() => setEditSeason(false)} /></Dialog>}
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-main">
        <div className="eyebrow hero-label"><span />{t("Инкубатор для школьников и студентов", "An incubator for high school and college students")}</div>
        <h1 id="hero-title">{t("Запусти свой стартап за", "Build your startup in")} <em>{t("28 дней.", "28 days.")}</em></h1>
        <p className="hero-subtitle">{t("Без скучных лекций и менторов.", "No boring lectures or mentors.")}</p>
        <p className="hero-description">{t("Каждую неделю — одно конкретное задание. Собери прототип, приведи первых пользователей из соцсетей и оформи результаты как кейс для портфолио.", "One clear assignment each week. Build a prototype, find your first users on social media, and turn your results into a portfolio case.")}</p>
        <div className="actions">
          {user ? <Link href="/dashboard/" className="button primary">{t("Открыть кабинет", "Open dashboard")} <ArrowRight size={17} aria-hidden /></Link>
            : <button type="button" className="button primary" disabled={!ready} onClick={() => openAuth(true)}>{t("Начать участие бесплатно", "Join for free")} <ArrowRight size={17} aria-hidden /></button>}
          <a href="#projects" className="button outline">{t("Смотреть проекты участников", "Explore participant projects")}</a>
        </div>
      </div>
      <aside className="hero-map" aria-label={t("Маршрут участника", "Your path through ORBITA")}>
        <div className="map-top eyebrow"><span><Orbit size={21} aria-hidden /> ORBITA</span><span>{local(db.season.name)}</span></div>
        <p className="map-title">{t("От идеи до запуска", "From idea to launch")}</p>
        <ol className="map-route">
          {[
            t("Создай профиль", "Create a profile"),
            t("Начни свой проект или найди команду", "Start a project or join a team"),
            t("Сдавай задания и собери кейс", "Submit reports and build a case study"),
          ].map((item, i) => <li key={i}><span>0{i + 1}</span>{item}</li>)}
        </ol>
      </aside>
      <dl className="hero-facts">
        <div><CalendarDays aria-hidden /><dt>{t("Старт потока", "Season starts")}</dt><dd>{hasSeason(db) ? seasonDate(db.season.start, db.language) : "—"}</dd></div>
        <div><Clock3 aria-hidden /><dt>{t("Длительность", "Duration")}</dt><dd>{t("4 недели", "4 weeks")}</dd></div>
        <div><Users aria-hidden /><dt>{t("Формат", "Format")}</dt><dd>{t("Соло или команда до 3 человек", "Solo or a team of up to 3")}</dd></div>
      </dl>
    </section>
    <SeasonProjects />
    <section id="how" className="section how-section">
      <header className="section-heading">
        <p className="eyebrow">{t("План на 28 дней", "The 28-day plan")}</p>
        <h2>{t("Как это работает", "How it works")}</h2>
        <p>{t("Выбери проект, выполняй задания по порядку и сдавай отчёт за каждую неделю в кабинете.", "Choose a project, work through the tasks in order, and submit a report each week in your dashboard.")}</p>
      </header>
      <div className="how-grid">
        {WEEKS.map((week, i) => <article className="how-card" key={i}>
          <p className="eyebrow">{t("Неделя", "Week")} 0{i + 1}</p><h3>{local(week.title)}</h3>
          <p>{local(week.task)}</p>
          <div><strong>{t("Что сдать", "What to submit")}</strong><p>{local(week.proof)}</p></div>
        </article>)}
      </div>
    </section>
  </main>;
}
