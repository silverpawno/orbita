import type { Language, LocalText } from "./content";

export const SEASON_STATUSES = ["open", "active", "finale", "closed"] as const;
export type CurrentStatus = typeof SEASON_STATUSES[number];
export type SeasonStatus = CurrentStatus | "completed" | "archived";
export type Season = { id: string; name: LocalText; theme: LocalText; status: SeasonStatus; start: string; finale: string; nextOpen?: string; description?: LocalText; startsAt?: number; endsAt?: number };

export const DEFAULT_SEASON: Season = {
  id: "cohort-02", name: ["Поток 02", "Cohort 02"],
  theme: ["Сервисы для студентов и образования", "Tools for students and education"],
  status: "open", start: "2026-12-01", finale: "2026-12-29", nextOpen: "2026-12-30",
};

export const PAST_SEASONS: Season[] = [
  { id: "cohort-01", name: ["Поток 01", "Cohort 01"], theme: ["Повседневная жизнь кампуса", "Campus life"], status: "completed", start: "2026-10-26", finale: "2026-11-22" },
  { id: "cohort-00", name: ["Поток 00", "Cohort 00"], theme: ["Открытая тема", "Open topic"], status: "archived", start: "2026-09-21", finale: "2026-10-18" },
];

export const STATUS_LABELS: Record<SeasonStatus, LocalText> = {
  open: ["Набор открыт", "Enrollment open"],
  active: ["Поток идёт", "In progress"],
  finale: ["Финал", "Demo Day"],
  closed: ["Набор закрыт", "Enrollment closed"],
  completed: ["Завершён", "Completed"],
  archived: ["Архив", "Archive"],
};

const SEED_HISTORICAL: Record<string, string> = {
  "second-serve": "cohort-01", "quiet-hours": "cohort-01", fieldwork: "cohort-01",
  "shelf-club": "cohort-00", "transit-zine": "cohort-00",
};

export const seedSeason = (id: string) => SEED_HISTORICAL[id] ?? DEFAULT_SEASON.id;
export const seasonDate = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(date + "T12:00:00Z"));

export function validSeasonDate(date: string) {
  const parsed = new Date(date + "T12:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
}

export const NO_SEASON: Season = { ...DEFAULT_SEASON, id: "none", name: ["Нет текущего потока", "No current cohort"], theme: ["", ""], status: "closed" };
export const SEASON_LENGTH = 28 * 24 * 60 * 60 * 1000;
export const COHORT_ZONE = "Asia/Qyzylorda";
export const seasonDay = (timestamp: number) => new Intl.DateTimeFormat("sv-SE", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: COHORT_ZONE,
}).format(timestamp);

export function remainingTime(deadline: number, now: number, language: Language) {
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const [hours, minutes, rest] = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return `${Math.floor(seconds / 86400)} ${language === "ru" ? "дн." : "d"} ${[hours, minutes, rest].map(unit => String(unit).padStart(2, "0")).join(":")}`;
}
