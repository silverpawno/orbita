"use client";

import { CalendarDays, Settings2, Orbit } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { accessOf, hasSeason } from "@/lib/store";
import { remainingTime, seasonDate, SEASON_STATUSES, STATUS_LABELS, validSeasonDate, type CurrentStatus } from "@/lib/seasons";
import { useOrbita } from "./provider";

export function EnrollmentHint() {
  const { db, t } = useOrbita();
  const next = db.season.nextOpen;
  return <p className="hint enrollment-hint">
    {t("Создание проектов доступно во время открытого набора.", "Projects can only be created while enrollment is open.")}
    {" "}{next ? t(`Следующий набор запланирован на ${seasonDate(next, db.language)}.`, `Next enrollment is planned for ${seasonDate(next, db.language)}.`)
      : t("Дату следующего набора объявим на главной.", "The next enrollment date will be announced on the home page.")}
  </p>;
}

export function SeasonBanner({ compact = false, edit }: { compact?: boolean; edit?: () => void }) {
  const { db, local, t, user } = useOrbita();
  const { season } = db;
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, season.endsAt ? 1000 : 60_000);
    return () => window.clearInterval(timer);
  }, [season.endsAt]);
  const days = now === undefined ? undefined : Math.max(0, Math.ceil((Date.parse(season.finale + "T23:59:59+05:00") - now) / 86_400_000));
  const dayWord = days === undefined ? "" : new Intl.PluralRules(db.language).select(days);
  const ruUnits = dayWord === "one" ? "день" : dayWord === "few" ? "дня" : "дней";
  const mayEdit = edit && user && accessOf(user) === "admin" && hasSeason(db);

  return <aside id={compact ? undefined : "current-season"} className={`season-banner${compact ? " compact" : ""}`} aria-label={t("Текущий сезон", "Current season")}>
    <span className="season-icon"><Orbit size={22} aria-hidden /></span>
    <div className="season-copy">
      <p className="eyebrow">{t("Текущий сезон", "Current season")}</p>
      <strong>{local(season.name)} {hasSeason(db) && <><span aria-hidden>·</span> {local(season.theme)}</>}</strong>
      <small>{season.status === "open" ? t("Открытая тема тоже доступна", "Open-topic projects are welcome")
        : season.nextOpen ? t(`Следующий набор — ${seasonDate(season.nextOpen, db.language)}`, `Next enrollment — ${seasonDate(season.nextOpen, db.language)}`) : null}</small>
      {season.description && <p className="hint">{local(season.description)}</p>}
    </div>
    {hasSeason(db) && <div className="season-meta">
      <span className="status-pill">{local(STATUS_LABELS[season.status])}</span>
      {season.endsAt && now !== undefined && season.status !== "completed" ? <span className="season-countdown season-clock">
        <CalendarDays size={15} aria-hidden /><time dateTime={new Date(season.endsAt).toISOString()}>{remainingTime(season.endsAt, now, db.language)}</time>
      </span> : days !== undefined && season.status !== "completed" && <span className="season-countdown"><CalendarDays size={15} aria-hidden />
        {days > 0 ? t(`До финала: ${days} ${ruUnits}`, `${days} ${days === 1 ? "day" : "days"} to Demo Day`) : t("Дата финала наступила", "Demo Day date reached")}</span>}
    </div>}
    {mayEdit && <button className="icon-button" type="button" onClick={edit}
      aria-label={t("Настроить сезон", "Manage season")} title={t("Настроить сезон", "Manage season")}><Settings2 size={18} aria-hidden /></button>}
  </aside>;
}

export function SeasonEditor({ close }: { close: () => void }) {
  const { db, user, t, local, mutate, flash } = useOrbita();
  const [error, setError] = useState("");
  const [status, setStatus] = useState<CurrentStatus | "completed">(() =>
    db.season.status === "completed" ? "completed" : SEASON_STATUSES.find(item => item === db.season.status) ?? "closed");
  const { season } = db;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();
    const name = [get("nameRu"), get("nameEn")] as const;
    const theme = [get("themeRu"), get("themeEn")] as const;
    const start = season.endsAt ? season.start : get("start"), finale = season.endsAt ? season.finale : get("finale"), nextOpen = get("nextOpen");
    const description = [get("descriptionRu"), get("descriptionEn") || get("descriptionRu")] as const;
    if (![...name, ...theme].every(Boolean) || !validSeasonDate(start) || !validSeasonDate(finale) || start > finale || (nextOpen && !validSeasonDate(nextOpen))) {
      setError(t("Заполни название, тему и проверь даты потока.", "Enter the name and theme and check the season dates."));
      return;
    }
    try {
      if (!user) return;
      await mutate({ type: "editSeason", id: season.id, name, theme, description: description[0] ? description : undefined, status, start, finale, nextOpen: nextOpen || undefined,
      });
      close();
      flash(t("Сезон обновлён.", "Season updated."));
    } catch {
      setError(t("Не удалось сохранить сезон. Проверь роль администратора.", "Could not save the season. Check your administrator role."));
    }
  }
  return <form className="form" onSubmit={save}>
    <div className="form-grid">
      <label>{t("Название · RU", "Name · RU")}<input required maxLength={48} name="nameRu" defaultValue={season.name[0]} /></label>
      <label>{t("Название · EN", "Name · EN")}<input required maxLength={48} name="nameEn" defaultValue={season.name[1]} /></label>
      <label>{t("Тема · RU", "Theme · RU")}<input required maxLength={95} name="themeRu" defaultValue={season.theme[0]} /></label>
      <label>{t("Тема · EN", "Theme · EN")}<input required maxLength={95} name="themeEn" defaultValue={season.theme[1]} /></label>
    </div>
    <label>{t("Описание · RU", "Description · RU")}<textarea rows={2} name="descriptionRu" maxLength={800} defaultValue={season.description?.[0]} /></label>
    <label>{t("Описание · EN", "Description · EN")}<textarea rows={2} name="descriptionEn" maxLength={800} defaultValue={season.description?.[1]} /></label>
    {season.status !== "completed" && <><label className="enrollment-toggle"><input type="checkbox" checked={status === "open"} onChange={event => setStatus(event.target.checked ? "open" : "closed")} />{t("Открыть набор проектов", "Open project enrollment")}</label>
    <label>{t("Статус сезона", "Season status")}<select value={status} onChange={event => setStatus(event.target.value as CurrentStatus)}>
      {SEASON_STATUSES.map(item => <option key={item} value={item}>{local(STATUS_LABELS[item])}</option>)}
    </select></label></>}
    {!season.endsAt && <div className="form-grid">
      <label>{t("Дата старта", "Start date")}<input required type="date" name="start" defaultValue={season.start} /></label>
      <label>{t("Дата финала", "Demo Day date")}<input required type="date" name="finale" defaultValue={season.finale} /></label>
    </div>}
    <label>{t("Следующий набор", "Next enrollment")}<input type="date" name="nextOpen" defaultValue={season.nextOpen} /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="button primary" type="submit">{t("Сохранить сезон", "Save season")}</button>
  </form>;
}
