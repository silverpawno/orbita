import { DEFAULT_SEASON, PAST_SEASONS, type Season } from "./seasons";
import { type Theme } from "./theme";
import { SEED, type Intent, type Language, type LocalText, type Role } from "./content";

export const ACCESS = ["member", "curator", "admin"] as const;
export type Access = typeof ACCESS[number];
export type Attachment = { id: string; name: string; bytes: number; kind: "photo" | "file" };
export type Note = { cursor?: string; id: string; author: string; body: string; at: number; invitation?: string; attachment?: Attachment };
export type Feedback = { author: string; body: string };

export type Profile = { id: string; name: string; telegram: string; role: Role; intent: Intent; skills?: string[]; access?: Access; city?: string; bio?: string; joinedAt?: number; avatar?: string; banner?: string; blocked?: boolean };
export type Account = Profile;
export type Report = { url: string; summary: string; date: number };
export type Project = { id: string; owner: string; name: string; summary: string; needs: Role | null; recruiting?: boolean; reports: Report[]; seasonId: string; details?: string; mvp?: string; track?: "season" | "open" };
export const POSITIONS = ["developer", "designer", "marketing", "analyst"] as const;
export type Position = typeof POSITIONS[number];
export const POSITION_LABELS: Record<Position, LocalText> = {
  developer: ["Разработчик", "Developer"],
  designer: ["Дизайнер", "Designer"],
  marketing: ["Маркетолог / TikTok", "Marketer / TikTok"],
  analyst: ["Бизнес-аналитик", "Business analyst"],
};
export const positionFor = (role?: Role): Position => role === "design" ? "designer" : role === "business" ? "analyst" : "developer";
export type Application = { id: string; projectId: string; applicantId: string; message: string; invitation?: boolean; position?: Position; state: "pending" | "accepted" | "declined" | "removed" };

export type Notice = {
  id: string; to: string | null; at: number;
} & (
  | { kind: "vote"; from: string; project: string; name: string }
  | { kind: "invite" | "application"; from: string; application: string; name: string }
  | { kind: "membership"; change: "accepted" | "declined" | "removed" | "position"; project: string; name: string; position?: Position; about?: string }
  | { kind: "season"; action: "started" | "status" | "deleted"; name: LocalText; status?: Season["status"] }
);

export type News = { id: string; author: string; authorName: string; title: LocalText; body: LocalText; at: number; urgent: boolean; image?: string };

export type Database = {
  version: 4;
  theme: Theme;
  language: Language;
  session: string | null;
  accounts: Account[];
  projects: Project[];
  applications: Application[];
  votes: Record<string, string[]>;
  checks: Record<string, number[]>;
  season: Season;
  pastSeasons: Season[];
  notes: Record<string, Note[]>;
  seen: Record<string, Record<string, number>>;
  feedback: Record<string, Feedback[]>;
  notices: Notice[];
  noticeReads: Record<string, string[]>;
  news: News[];
  dismissedNews: Record<string, string[]>;
};

export const EMPTY: Database = { version: 4, theme: "light", language: "ru", session: null, accounts: [], projects: [], applications: [], votes: {}, checks: {}, season: DEFAULT_SEASON, pastSeasons: PAST_SEASONS, notes: {}, seen: {}, feedback: {}, notices: [], noticeReads: {}, news: [], dismissedNews: {} };
export const TEAM_LIMIT = 3;
export const PROJECT_LIMIT = 3;
export const accessOf = (profile: Profile) => profile.access ?? "member";

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
export const normalizeHandle = (value: string) => value.trim().replace(/^@/, "").toLowerCase();
export const validHandle = (value: string) => /^[a-z][a-z0-9_]{4,31}$/i.test(value);
export const recruits = (project: Project) => project.recruiting ?? Boolean(project.needs);
export const projectMemberCount = (db: Database, id: string) => 1 + db.applications.filter(app => app.projectId === id && app.state === "accepted").length;
export function isMember(db: Pick<Database, "applications">, project: Project, user: string) {
  return project.owner === user || db.applications.some(app =>
    app.projectId === project.id && app.applicantId === user && app.state === "accepted");
}

export function memberProjects(db: Database, user: string) {
  return db.projects.filter(project => isMember(db, project, user));
}

export const hasSeason = (db: Database) => db.season.id !== "none";
export const allSeasons = (db: Database) => (hasSeason(db) ? [db.season, ...db.pastSeasons] : db.pastSeasons);
export const seasonById = (db: Database, id: string) => allSeasons(db).find(season => season.id === id);
export const enrollmentOpen = (db: Database) => hasSeason(db) && db.season.status === "open" && (!db.season.endsAt || Date.now() < db.season.endsAt);
export const canRecruit = (db: Database, seasonId: string) => seasonId === db.season.id && enrollmentOpen(db);

export function settleSeason(db: Database, now = Date.now()): Database {
  const season = db.season;
  if (!season.endsAt || now < season.endsAt || season.status === "completed") return db;
  const id = `season-finished:${season.id}:${season.endsAt}`;
  return {
    ...db, season: { ...season, status: "completed" },
    notices: db.notices.some(notice => notice.id === id) ? db.notices : [
      { id, to: null, at: season.endsAt, kind: "season", action: "status", name: season.name, status: "completed" },
      ...db.notices,
    ],
  };
}
export const currentProjectCount = (db: Database, user: string) =>
  memberProjects(db, user).filter(project => project.seasonId === db.season.id).length;

export function canJoin(db: Database, project: Project, user: string) {
  return canRecruit(db, project.seasonId) && !db.accounts.some(account => account.id === user && account.blocked) && !isMember(db, project, user) &&
    projectMemberCount(db, project.id) < TEAM_LIMIT && currentProjectCount(db, user) < PROJECT_LIMIT;
}

export function projectTarget(db: Database, id: string) {
  return db.projects.find(project => project.id === id) ?? SEED.find(project => project.id === id);
}

export function publicURL(value: string) {
  try {
    const url = new URL(value.trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export type Snapshot = { name: string; project: string; dates: number[]; highlights?: string[] };

export function parseSnapshot(hash: string): Snapshot | null {
  if (!hash.startsWith("#case=") || hash.length > 10000) return null;
  try {
    const data: Snapshot = JSON.parse(decodeURIComponent(hash.slice(6)));
    if (!data || typeof data.name !== "string" || !data.name.trim() || data.name.length > 42 ||
        typeof data.project !== "string" || !data.project.trim() || data.project.length > 48 ||
        !Array.isArray(data.dates) || !data.dates.length || data.dates.length > 4 ||
        !data.dates.every(date => Number.isInteger(date) && date > 0 && date <= 4_102_444_800_000)) return null;
    if (data.highlights !== undefined && (!Array.isArray(data.highlights) || data.highlights.length !== data.dates.length || !data.highlights.every(text => typeof text === "string" && text.length <= 120))) return null;
    return data;
  } catch {
    return null;
  }
}
