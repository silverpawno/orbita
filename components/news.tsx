"use client";

import Link from "next/link";
import { ArrowUpRight, Crown, ImagePlus, Megaphone, Newspaper, Orbit, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { dataURL, optimizeImage } from "@/lib/media";
import { accessOf, type News } from "@/lib/store";
import { uploadError } from "./media";
import { Dialog, useOrbita } from "./provider";

const SEED_NEWS: News[] = [
  {
    id: "orbita-journal-1", author: "orbita", authorName: "ORBITA",
    title: ["С чего начать первую неделю", "How to start your first week"],
    body: [
      "Спроси десять человек о проблеме, которую хочешь решить. Узнай, как они справляются с ней сейчас и что их раздражает больше всего.\n\nСохрани ответы и сформулируй одну гипотезу. Принеси её в первый отчёт — у команды появится ясная задача для прототипа.",
      "Ask ten people about the problem you want to solve. Find out how they handle it today and what frustrates them most.\n\nSave the answers and write down one hypothesis. Include it in your first report to give the team a clear problem to tackle in the prototype.",
    ],
    at: Date.UTC(2026, 10, 25, 12), urgent: false,
  },
  {
    id: "orbita-journal-2", author: "orbita", authorName: "ORBITA",
    title: ["Как собирать команду до трёх человек", "How to build a team of up to three"],
    body: [
      "Определи, какой работы больше всего на этой неделе. Для MVP ищи того, кто поможет собрать рабочий сценарий. Для запуска — того, кто умеет привлечь первых пользователей.",
      "Decide what work matters most this week. For an MVP, look for someone who can build the core flow. For launch, find someone who can bring in your first users.",
    ],
    at: Date.UTC(2026, 10, 22, 10), urgent: false,
  },
];

export function NewsComposer({ onPublish }: { onPublish?: () => void }) {
  const { user, t, mutate, flash } = useOrbita();
  const [image, setImage] = useState<string>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  if (!user || accessOf(user) !== "admin" || user.blocked) return null;

  async function choose(file?: File) {
    if (!file || busy.current) return;
    busy.current = true;
    setWorking(true);
    setError("");
    try {
      const cover = await dataURL(await optimizeImage(file, { width: 1440, height: 1000, budget: 135_000 }));
      if (alive.current) setImage(cover);
    } catch (failure) {
      if (alive.current) setError(uploadError(failure, t));
    } finally {
      busy.current = false;
      if (alive.current) setWorking(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || busy.current) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const ruTitle = field("titleRu"), ruBody = field("bodyRu");
    if (!ruTitle || !ruBody) { setError(t("Введи заголовок и текст новости.", "Enter a headline and article text.")); return; }
    try {
      await mutate({ type: "publish",
        title: [ruTitle, field("titleEn") || ruTitle], body: [ruBody, field("bodyEn") || ruBody],
        urgent: form.get("urgent") === "on", image,
      });
      element.reset();
      setImage(undefined);
      setError("");
      flash(t("Новость опубликована.", "News published."));
      onPublish?.();
    } catch {
      setError(t("Не удалось опубликовать новость. Попробуй снова.", "Could not publish the article. Try again."));
    }
  }

  return <form className="form news-form" onSubmit={submit}>
    <label>{t("Заголовок · RU", "Headline · RU")}<input name="titleRu" required maxLength={100} /></label>
    <label>{t("Текст новости · RU", "Article text · RU")}<textarea name="bodyRu" rows={5} required maxLength={4000} /></label>
    <details className="news-translation"><summary>{t("Добавить английскую версию", "Add an English version")}</summary>
      <label>{t("Заголовок · EN", "Headline · EN")}<input name="titleEn" maxLength={100} /></label>
      <label>{t("Текст новости · EN", "Article text · EN")}<textarea name="bodyEn" rows={4} maxLength={4000} /></label>
    </details>
    <div className="news-upload">
      {image && <img src={image} alt="" />}
      <label><span><ImagePlus size={18} aria-hidden />{t("Фото или обложка · до 3 МБ", "Photo or cover · up to 3 MB")}</span>
        <input type="file" accept="image/*" disabled={working}
          onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void choose(file); }} />
      </label>
      {image && <button className="text-link" type="button" disabled={working} onClick={() => setImage(undefined)}>{t("Убрать фото", "Remove photo")}</button>}
    </div>
    <label className="check-row"><input type="checkbox" name="urgent" />{t("Показать как всплывающее объявление на главной для всех", "Show this as an announcement on the home page for everyone")}</label>
    {working && <p className="hint" role="status">{t("Сжимаем обложку…", "Optimizing the cover…")}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" className="button primary" disabled={working}><Plus size={17} aria-hidden />{t("Опубликовать новость", "Publish news")}</button>
  </form>;
}

export function NewsPage() {
  const { db, t, local, user, showProfile } = useOrbita();
  const [compose, setCompose] = useState(false);
  const articles = [...db.news, ...SEED_NEWS].sort((a, b) => b.at - a.at);
  const day = new Intl.DateTimeFormat(db.language, { dateStyle: "long", timeZone: "Asia/Qyzylorda" });
  const admin = user && accessOf(user) === "admin" && !user.blocked;
  return <main className="wrap page-space news-page">
    <header className="workspace-intro">
      <div><p className="eyebrow">{t("Журнал ORBITA", "ORBITA journal")}</p><h1>{t("Новости", "News")}</h1>
        <p>{t("Анонсы потоков, обновления и заметки для команд.", "Cohort announcements, updates, and notes for teams.")}</p></div>
      {admin && <button type="button" className="button primary" onClick={() => setCompose(true)}><Plus size={17} aria-hidden />{t("Опубликовать новость", "Publish news")}</button>}
    </header>
    <div className="news-feed">{articles.map((article, index) => {
      const author = db.accounts.find(account => account.id === article.author);
      return <article id={article.id} className="news-article" key={article.id}>
        <div className={`news-cover cover-${index % 2}`}>
          {article.image ? <img src={article.image} alt="" /> : <div className="news-cover-art" aria-hidden>
            {article.urgent ? <Megaphone size={58} strokeWidth={1.1} /> : <Orbit size={76} strokeWidth={1.05} />}
            <span>ORBITA</span>
          </div>}
        </div>
        <div className="news-content">
          <div className="news-meta"><time dateTime={new Date(article.at).toISOString()}>{day.format(article.at)}</time>
            <span className="news-author">{author ? <button className="role-name" type="button" onClick={() => showProfile(author.id)}>{author.name}</button> : article.authorName}</span>
            <span className="admin-marker"><Crown size={13} aria-hidden />{t("Администратор", "Administrator")}</span>
            {article.urgent && <span className="status-pill">{t("Анонс", "Announcement")}</span>}
          </div>
          <h2>{local(article.title)}</h2><p>{local(article.body)}</p>
        </div>
      </article>;
    })}</div>
    {admin && compose && <Dialog title={t("Опубликовать новость", "Publish news")} close={() => setCompose(false)} variant="project">
      <NewsComposer onPublish={() => setCompose(false)} />
    </Dialog>}
  </main>;
}

const GUEST_ANNOUNCEMENTS = "orbita:guest-announcements";

export function Announcement() {
  const { db, user, t, local, mutate, ready, flash } = useOrbita();
  const [guestHidden, setGuestHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(GUEST_ANNOUNCEMENTS) ?? "[]");
      if (Array.isArray(stored)) setGuestHidden(stored.filter(item => typeof item === "string"));
    } catch { /* Guest dismissals are optional. */ }
  }, []);
  if (!ready) return null;
  const audience = user?.id ?? "guest";
  const hidden = user ? db.dismissedNews[audience] ?? [] : guestHidden;
  const article = [...db.news].sort((a, b) => b.at - a.at).find(item => item.urgent && !hidden.includes(item.id));
  if (!article) return null;
  const current = article;

  async function dismiss() {
    try {
      if (user) await mutate({ type: "dismiss", news: current.id });
      else {
        const next = [...guestHidden, current.id];
        localStorage.setItem(GUEST_ANNOUNCEMENTS, JSON.stringify(next));
        setGuestHidden(next);
      }
    } catch {
      flash(t("Не удалось скрыть объявление.", "Could not dismiss the announcement."));
    }
  }

  return <aside className="announcement" aria-label={t("Объявление ORBITA", "ORBITA announcement")}>
    <span className="section-icon"><Megaphone size={20} aria-hidden /></span>
    <div><p className="eyebrow">{t("Анонс", "Announcement")}</p><strong>{local(article.title)}</strong><p className="announcement-text">{local(article.body)}</p>
      <Link href={`/news/#${article.id}`} className="text-link">{t("Читать новость", "Read the news")}<ArrowUpRight size={14} aria-hidden /></Link>
    </div>
    <button className="icon-button" type="button" onClick={dismiss} aria-label={t("Закрыть объявление", "Dismiss announcement")}><X size={17} aria-hidden /></button>
  </aside>;
}
