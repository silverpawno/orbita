import type { LocalText } from "./content";
import { activeAccount, addNotice } from "./collaboration";
import { NO_SEASON, SEASON_LENGTH, seasonDay, type Season } from "./seasons";
import { ACCESS, accessOf, hasSeason, normalizeHandle, validHandle, type Access, type Database, type News } from "./store";

export function requireAdmin(db: Database, actor: string) {
  const admin = activeAccount(db, actor);
  if (accessOf(admin) !== "admin") throw new Error("admin");
  return admin;
}

export const hasAdmin = (db: Database) => db.accounts.some(account => accessOf(account) === "admin" && !account.blocked);

export function startSeason(db: Database, actor: string, name: LocalText, theme: LocalText, description: LocalText, now = Date.now()) {
  requireAdmin(db, actor);
  if (![...name, ...theme, ...description].every(value => value.trim())) throw new Error("fields");
  const endsAt = now + SEASON_LENGTH;
  const season: Season = {
    id: crypto.randomUUID(), name, theme, description, status: "open",
    start: seasonDay(now), finale: seasonDay(endsAt), startsAt: now, endsAt,
  };
  return addNotice({
    ...db, season, pastSeasons: hasSeason(db) ? [{ ...db.season, status: "completed" }, ...db.pastSeasons] : db.pastSeasons,
  }, { to: null, kind: "season", action: "started", name });
}

export function updateSeason(db: Database, actor: string, season: Season) {
  requireAdmin(db, actor);
  if (!hasSeason(db) || season.id !== db.season.id ||
      (season.endsAt && Date.now() >= season.endsAt && season.status !== "completed") ||
      (db.season.status === "completed" && season.status !== "completed")) throw new Error("season");
  const next = { ...db, season };
  return db.season.status === season.status ? next
    : addNotice(next, { to: null, kind: "season", action: "status", name: season.name, status: season.status });
}

export function removeSeason(db: Database, actor: string, id: string, seedIds: string[]) {
  requireAdmin(db, actor);
  if (!hasSeason(db) || db.season.id !== id) throw new Error("season");
  const removedIds = new Set([...db.projects.filter(project => project.seasonId === id).map(project => project.id), ...seedIds]);
  const roomKeys = new Set([...removedIds].map(project => `team/${project}`));
  const notes = Object.fromEntries(Object.entries(db.notes).filter(([key]) => !roomKeys.has(key)));
  const seen = Object.fromEntries(Object.entries(db.seen).map(([user, rooms]) =>
    [user, Object.fromEntries(Object.entries(rooms).filter(([key]) => !roomKeys.has(key)))]));
  return addNotice({
    ...db, season: NO_SEASON, projects: db.projects.filter(project => !removedIds.has(project.id)),
    applications: db.applications.filter(app => !removedIds.has(app.projectId)),
    votes: Object.fromEntries(Object.entries(db.votes).filter(([key]) => !removedIds.has(key))),
    feedback: Object.fromEntries(Object.entries(db.feedback).filter(([key]) => !removedIds.has(key))),
    checks: Object.fromEntries(Object.entries(db.checks).filter(([key]) => !removedIds.has(key.split(":")[0]))),
    notes, seen,
  }, { to: null, kind: "season", action: "deleted", name: db.season.name });
}

export function moderateAccount(db: Database, actor: string, id: string, next: {
  name: string; telegram: string; bio: string; access: Access; blocked: boolean;
}) {
  requireAdmin(db, actor);
  const target = db.accounts.find(item => item.id === id);
  const name = next.name.trim(), telegram = normalizeHandle(next.telegram), bio = next.bio.trim();
  if (!target || !name || name.length > 42 || bio.length > 300 || !validHandle(telegram) ||
      telegram.startsWith("orbita_demo_") || !ACCESS.includes(next.access)) throw new Error("fields");
  if (db.accounts.some(account => account.id !== id && account.telegram === telegram)) throw new Error("handle");
  if (accessOf(target) === "admin" && !target.blocked && (next.blocked || next.access !== "admin") &&
      !db.accounts.some(account => account.id !== id && !account.blocked && accessOf(account) === "admin")) throw new Error("last-admin");
  return {
    ...db, accounts: db.accounts.map(account => account.id === id ? { ...account, access: next.access, blocked: next.blocked, name, telegram, bio } : account),
  };
}

export function publishNews(db: Database, actor: string, article: Omit<News, "id" | "author" | "authorName" | "at">) {
  const admin = requireAdmin(db, actor);
  if (![...article.title, ...article.body].every(value => value.trim()) ||
      article.title.some(title => title.length > 100) || article.body.some(body => body.length > 4000)) throw new Error("fields");
  return { ...db, news: [
    { ...article, id: crypto.randomUUID(), author: admin.id, authorName: admin.name, at: Date.now() }, ...db.news,
  ] };
}
