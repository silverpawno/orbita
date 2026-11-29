"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Copy, FileText, Orbit, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { useOrbita } from "./provider";
import { WEEKS } from "@/lib/content";
import { createPortfolio, getPortfolio } from "@/lib/api";
import { memberProjects, parseSnapshot, type Snapshot } from "@/lib/store";

export function Portfolio() {
  const { db, user, ready, t, local, flash } = useOrbita();
  const params = useSearchParams();
  const selection = params.get("project");
  const publicId = params.get("case");
  const [remote, setRemote] = useState<{ id: string; result?: Snapshot }>();
  const [hash, setHash] = useState<string>();
  const [shareURL, setShareURL] = useState("");
  const [includeHighlights, setIncludeHighlights] = useState(false);
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (!publicId) return;
    let stopped = false;
    void getPortfolio(publicId).then(({ snapshot }) => {
      if (!stopped) setRemote({ id: publicId, result: snapshot });
    }, () => { if (!stopped) setRemote({ id: publicId }); });
    return () => { stopped = true; };
  }, [publicId]);

  const shared = Boolean(publicId || hash?.startsWith("#case="));
  const projects = user ? memberProjects(db, user.id) : [];
  const active = selection ? projects.find(project => project.id === selection) : projects[0];
  const personal: Snapshot | null = active?.reports.length && user ? {
    name: user.name, project: active.name, dates: active.reports.map(report => report.date),
  } : null;
  const snapshot = publicId ? remote?.id === publicId ? remote.result : undefined : shared && hash ? parseSnapshot(hash) : personal;
  const progress = snapshot?.dates.length ?? 0;
  const complete = progress === 4;
  const formatter = new Intl.DateTimeFormat(db.language === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  async function share() {
    if (!personal || !active) return;
    const base = new URL("/portfolio/", window.location.origin);
    try {
      const result = await createPortfolio(active.id, includeHighlights);
      base.searchParams.set("case", result.id);
      setShareURL(base.href);
    } catch {
      flash(t("Не удалось сохранить ссылку на кейс.", "Could not save the case study link."));
      return;
    }
    try {
      await navigator.clipboard.writeText(base.href);
      flash(t("Ссылка скопирована.", "Link copied."));
    } catch {
      flash(t("Скопируй ссылку из поля ниже.", "Copy the link from the field below."));
    }
  }

  return <main className="wrap page-space portfolio-page">
    <Link className="text-link back" href={shared ? "/" : active ? `/dashboard/?project=${active.id}` : "/dashboard/"}><ArrowLeft size={17} aria-hidden />{shared ? t("На главную", "Back to home") : t("В кабинет", "Back to dashboard")}</Link>
    {!ready || hash === undefined || (publicId && publicId !== remote?.id) ? <p>{t("Открываем портфолио…", "Opening the portfolio…")}</p> : snapshot ? <>
      <article className="certificate">
        <header className="certificate-band"><span><Orbit size={23} aria-hidden /> ORBITA</span><span>PROOF OF WORK</span></header>
        <div className="certificate-inner">
          <div className="certificate-top">
            <div><p className="eyebrow">{complete ? t("Поток завершён", "Season completed") : t("Промежуточный результат", "Progress to date")}</p>
              <h1>{complete ? t("Сертификат участника", "Certificate of completion") : t("Портфолио участника", "Participant portfolio")}</h1>
              <p className="certificate-name">{snapshot.name}</p><p className="certificate-project">{t("Проект", "Project")} · {snapshot.project}</p></div>
            <div className="certificate-stamp" aria-label={t(`${progress} из 4 недель`, `${progress} of 4 weeks`)}><BadgeCheck size={27} aria-hidden /><strong>{progress}/4</strong><span>{t("НЕДЕЛЬ", "WEEKS")}</span></div>
          </div>
          <ol className="certificate-results">
            {WEEKS.map((week, i) => {
              const date = snapshot.dates[i];
              const result = shared ? snapshot.highlights?.[i] : active?.reports[i]?.summary;
              return <li key={i}><span className="result-index">0{i + 1}</span><div><strong>{local(week.title)}</strong>{result && <p>{result}</p>}
                {!shared && active?.reports[i] && <a className="text-link" href={active.reports[i].url} target="_blank" rel="noreferrer">{t("Ссылка на работу", "View submitted work")}<ArrowUpRight size={14} aria-hidden /></a>}</div>
                <span className="result-date">{date ? formatter.format(date) : t("Впереди", "Upcoming")}</span></li>;
            })}
          </ol>
          <p className="hint">{t("Демо ORBITA · Данные из отчётов участника, без независимой проверки.", "ORBITA demo · Based on participant reports without independent verification.")}</p>
        </div>
      </article>
      <section className="portfolio-actions" aria-label={t("Поделиться результатом", "Share your work")}>
        <div className="actions">
          {!shared && <button className="button primary" type="button" onClick={share}><Copy size={17} aria-hidden />{t("Скопировать ссылку на кейс", "Copy case study link")}</button>}
          <button className="button outline" type="button" onClick={() => window.print()}><Printer size={17} aria-hidden />{t("Распечатать / Сохранить PDF", "Print / Save PDF")}</button>
        </div>
        {!shared && <>
          <p className="hint">{t("По ссылке видны имя, название проекта и даты отчётов. Telegram и ссылки на работы остаются в кабинете.", "The link includes your name, project name, and report dates. Telegram details and evidence URLs stay in your dashboard.")}</p>
          <label className="share-check"><input type="checkbox" checked={includeHighlights} onChange={event => { setIncludeHighlights(event.target.checked); setShareURL(""); }} />{t("Добавить короткие выдержки из отчётов", "Include short excerpts from reports")}</label>
          {shareURL && <label className="share-url">{t("Публичная ссылка", "Public link")}<input readOnly value={shareURL} onFocus={event => event.currentTarget.select()} /></label>}
        </>}
      </section>
    </> : <article className="preview-sheet">
      <FileText size={31} aria-hidden />
      <h1>{shared ? t("Кейс не найден", "Case study not found") : t("Мой сертификат / Портфолио", "My certificate / Portfolio")}</h1>
      <p>{shared ? t("Проверь, что скопировал ссылку целиком.", "Check that you copied the complete link.") : t("Сдай первый отчёт, чтобы появилась страница портфолио. После четвёртого она станет сертификатом участника.", "Submit your first report to unlock your portfolio. After the fourth report, it becomes your certificate of completion.")}</p>
      {!shared && <Link className="button primary" href="/dashboard/">{t("Перейти в кабинет", "Go to dashboard")}</Link>}
    </article>}
  </main>;
}
