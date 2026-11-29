import { NO_SEASON, type Season } from "@/lib/seasons";
import { EMPTY, accessOf, positionFor, type Account, type Database, type Notice, type Position, type Project } from "@/lib/store";
import type { Intent, Role } from "@/lib/content";
import type { Theme } from "@/lib/theme";
import { rpc } from "./rpc";

type Preferences = { language?: "ru" | "en"; theme?: Theme };
export type State = Database & { revision: string; preferences: Record<string, Preferences> };
export type InviteNote = { actor: string; room: string; id: string; request: string };
type ProfileRow = {
  id: string; full_name: string; username: string; role: Account["access"]; specialization: Role; intent: Intent;
  city: string | null; bio: string | null; skills: string[]; avatar_url: string | null; banner_url: string | null;
  is_banned: boolean; created_at: string;
};
type SeasonRow = {
  id: string; title: string; title_en: string; theme: string; theme_en: string;
  description: string | null; description_en: string | null;
  status: "open" | "active" | "closed"; stage: "finale" | "completed" | "archived" | null; is_current: boolean;
  starts_on: string; ends_on: string; next_open: string | null; starts_at: string | null; ends_at: string | null;
};
type ProjectRow = {
  id: string; founder_id: string; season_id: string; title: string; tagline: string;
  description: string | null; demo_url: string | null; looking_for_roles: Role[]; recruiting: boolean | null;
  track: Project["track"]; current_week: number; votes_count: number;
};
type RequestRow = {
  id: string; project_id: string; user_id: string; type: "application" | "invite"; role_requested: Position;
  message: string; status: "pending" | "accepted" | "rejected"; is_revoked: boolean;
};
type ReportRow = { project_id: string; week_number: number; summary: string; proof_url: string; created_at: string };
type NoticeRow = {
  id: string; user_id: string | null; type: Notice["kind"]; title: string; title_en: string | null; body: string;
  related_id: string | null; from_id: string | null; about_id: string | null; position: Position | null;
  event: string | null; stage: Season["status"] | null; created_at: string; is_read?: boolean;
};
type NewsRow = {
  id: string; author_id: string | null; author_name: string; title: string; title_en: string; content: string; content_en: string;
  image_url: string | null; is_popup_announcement: boolean; created_at: string;
};
type Rows = {
  revision: string; profiles: ProfileRow[]; seasons: SeasonRow[]; projects: ProjectRow[]; weekly_reports: ReportRow[];
  team_requests: RequestRow[]; project_votes: { project_id: string; user_id: string }[];
  orbita_sample_votes: { sample_id: string; user_id: string }[];
  project_check_items: { project_id: string; week_number: number; item_index: number }[];
  project_feedback: { project_id: string; author_id: string; body: string }[];
  notifications: NoticeRow[]; notification_reads: { user_id: string; notification_id: string }[];
  news: NewsRow[]; news_dismissals: { user_id: string; news_id: string }[];
  profile_preferences: (Preferences & { user_id: string })[];
};

const optional = <T>(value: T | null) => value ?? undefined;
const date = (timestamp?: number) => timestamp === undefined ? null : new Date(timestamp).toISOString();
const time = (iso: string | null) => iso ? Date.parse(iso) : undefined;

function group<Row, Value>(rows: Row[], key: (row: Row) => string, value: (row: Row) => Value) {
  const result: Record<string, Value[]> = Object.create(null);
  for (const row of rows) (result[key(row)] ??= []).push(value(row));
  return result;
}

function seasonFrom(row: SeasonRow): Season {
  return {
    id: row.id, name: [row.title, row.title_en], theme: [row.theme, row.theme_en],
    description: row.description ? [row.description, row.description_en ?? row.description] : undefined,
    status: row.stage ?? row.status, start: row.starts_on, finale: row.ends_on, nextOpen: optional(row.next_open),
    startsAt: time(row.starts_at), endsAt: time(row.ends_at),
  };
}

function noticeFrom(row: NoticeRow): Notice | undefined {
  const base = { id: row.id, to: row.user_id, at: Date.parse(row.created_at) };
  switch (row.type) {
    case "vote": return row.from_id && row.related_id ? { ...base, kind: "vote", from: row.from_id, project: row.related_id, name: row.title } : undefined;
    case "invite":
    case "application": return row.from_id && row.related_id ? { ...base, kind: row.type, from: row.from_id, application: row.related_id, name: row.title } : undefined;
    case "membership":
      if (row.related_id && (row.event === "accepted" || row.event === "declined" || row.event === "removed" || row.event === "position")) {
        return { ...base, kind: "membership", project: row.related_id, name: row.title,
          change: row.event, position: optional(row.position), about: optional(row.about_id) };
      }
      return undefined;
    case "season":
      if (row.event === "started" || row.event === "status" || row.event === "deleted") {
        return { ...base, kind: "season", name: [row.title, row.title_en ?? row.title], action: row.event, status: optional(row.stage) };
      }
      return undefined;
  }
}

export async function workspace(): Promise<State> {
  let rows = await rpc<Rows>("orbita_workspace");
  let current = rows.seasons.find(row => row.is_current);
  if (current?.ends_at && Date.parse(current.ends_at) <= Date.now() && current.stage !== "completed") {
    await rpc<boolean>("orbita_finish_expired_season");
    rows = await rpc<Rows>("orbita_workspace");
    current = rows.seasons.find(row => row.is_current);
  }
  const reports = group(rows.weekly_reports, row => row.project_id, row =>
    ({ url: row.proof_url, summary: row.summary, date: Date.parse(row.created_at) }));
  return {
    ...EMPTY, revision: rows.revision,
    accounts: rows.profiles.map(row => ({
      id: row.id, name: row.full_name, telegram: row.username, role: row.specialization, intent: row.intent,
      city: optional(row.city), bio: optional(row.bio), skills: row.skills, avatar: optional(row.avatar_url),
      banner: optional(row.banner_url), blocked: row.is_banned, access: row.role, joinedAt: Date.parse(row.created_at),
    })),
    season: current ? seasonFrom(current) : NO_SEASON,
    pastSeasons: rows.seasons.filter(row => !row.is_current).map(seasonFrom),
    projects: rows.projects.map(row => ({
      id: row.id, owner: row.founder_id, seasonId: row.season_id, name: row.title, summary: row.tagline, details: optional(row.description),
      mvp: optional(row.demo_url), needs: row.looking_for_roles[0] ?? null, recruiting: optional(row.recruiting),
      reports: reports[row.id] ?? [], track: row.track,
    })),
    applications: rows.team_requests.map(row => ({
      id: row.id, projectId: row.project_id, applicantId: row.user_id, invitation: row.type === "invite",
      position: row.role_requested, message: row.message,
      state: row.is_revoked ? "removed" : row.status === "rejected" ? "declined" : row.status,
    })),
    votes: { ...group(rows.project_votes, row => row.project_id, row => row.user_id),
      ...group(rows.orbita_sample_votes, row => row.sample_id, row => row.user_id) },
    checks: group(rows.project_check_items, row => `${row.project_id}:${row.week_number - 1}`, row => row.item_index),
    feedback: group(rows.project_feedback, row => row.project_id, row => ({ author: row.author_id, body: row.body })),
    notices: rows.notifications.map(noticeFrom).filter(notice => notice !== undefined),
    noticeReads: group(rows.notification_reads, row => row.user_id, row => row.notification_id),
    news: rows.news.map(row => ({
      id: row.id, author: row.author_id ?? "", authorName: row.author_name, title: [row.title, row.title_en],
      body: [row.content, row.content_en], at: Date.parse(row.created_at), image: optional(row.image_url), urgent: row.is_popup_announcement,
    })),
    dismissedNews: group(rows.news_dismissals, row => row.user_id, row => row.news_id),
    preferences: Object.fromEntries(rows.profile_preferences.map(row => [row.user_id, { language: row.language, theme: row.theme }])),
  };
}

function seasonTo(season: Season, current: boolean): SeasonRow {
  const { status } = season;
  const stage = status === "finale" || status === "archived" || status === "completed" ? status : null;
  return {
    id: season.id, title: season.name[0], title_en: season.name[1], theme: season.theme[0], theme_en: season.theme[1],
    description: season.description?.[0] ?? null, description_en: season.description?.[1] ?? null,
    status: status === "open" || status === "active" ? status : "closed", stage,
    is_current: current, starts_on: season.start, ends_on: season.finale, next_open: season.nextOpen ?? null,
    starts_at: date(season.startsAt), ends_at: date(season.endsAt),
  };
}

function noticeTo(notice: Notice): NoticeRow {
  const base = { id: notice.id, user_id: notice.to, created_at: date(notice.at)!, type: notice.kind, title: "",
    title_en: null, body: "", related_id: null, from_id: null, about_id: null, position: null, event: null, stage: null };
  switch (notice.kind) {
    case "vote": return { ...base, title: notice.name, related_id: notice.project, from_id: notice.from, body: "vote" };
    case "invite":
    case "application": return { ...base, title: notice.name, related_id: notice.application, from_id: notice.from, body: notice.kind };
    case "membership": return { ...base, title: notice.name, related_id: notice.project, event: notice.change, body: notice.change,
      position: notice.position ?? null, about_id: notice.about ?? null };
    case "season": return { ...base, title: notice.name[0], title_en: notice.name[1], event: notice.action, body: notice.action, stage: notice.status ?? null };
  }
}

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function records(state: State) {
  const projects = new Map(state.projects.map(project => [project.id, project]));
  const accounts = new Map(state.accounts.map(account => [account.id, account]));
  const members = state.projects.map(project => ({
    id: project.id, project_id: project.id, user_id: project.owner,
    role_in_team: positionFor(accounts.get(project.owner)?.role), is_founder: true,
  }));
  const requests = state.applications.map(app => {
    const position = app.position ?? positionFor(accounts.get(app.applicantId)?.role);
    if (app.state === "accepted" && projects.has(app.projectId)) {
      members.push({ id: app.id, project_id: app.projectId, user_id: app.applicantId, role_in_team: position, is_founder: false });
    }
    return { id: app.id, project_id: app.projectId, user_id: app.applicantId, type: app.invitation ? "invite" : "application",
      message: app.message, role_requested: position,
      status: app.state === "declined" || app.state === "removed" ? "rejected" : app.state,
      is_revoked: app.state === "removed" };
  });
  const voteRows = Object.entries(state.votes).flatMap(([key, voters]) => voters.map(voter => [key, voter] as const));
  const noticeIds = new Set(state.notices.map(notice => notice.id));
  const readRows = Object.entries(state.noticeReads).flatMap(([user, notices]) =>
    notices.filter(id => noticeIds.has(id)).map(id => ({ user_id: user, notification_id: id })));
  return {
    profiles: state.accounts.map(row => ({
      id: row.id, full_name: row.name, username: row.telegram, role: accessOf(row), specialization: row.role, intent: row.intent,
      city: row.city ?? null, bio: row.bio ?? null, skills: row.skills ?? [], avatar_url: row.avatar ?? null,
      banner_url: row.banner ?? null, is_banned: row.blocked ?? false,
    })),
    seasons: [...state.pastSeasons.map(season => seasonTo(season, false)), ...(state.season.id === "none" ? [] : [seasonTo(state.season, true)])],
    projects: state.projects.map(project => ({
      id: project.id, founder_id: project.owner, season_id: project.seasonId, title: project.name, tagline: project.summary,
      description: project.details ?? null, demo_url: project.mvp ?? null, looking_for_roles: project.needs ? [project.needs] : [],
      recruiting: project.recruiting ?? null, track: project.track ?? "season", current_week: Math.min(4, project.reports.length + 1),
      votes_count: state.votes[project.id]?.length ?? 0,
    })),
    team_requests: requests,
    project_members: members,
    weekly_reports: state.projects.flatMap(project => project.reports.map((report, index) => ({
      project_id: project.id, week_number: index + 1, summary: report.summary, proof_url: report.url, created_at: date(report.date),
    }))),
    notifications: state.notices.map(notice => ({
      ...noticeTo(notice), is_read: notice.to ? Boolean(state.noticeReads[notice.to]?.includes(notice.id)) : false,
    })),
    news: state.news.map(item => ({
      id: item.id, author_id: item.author || null, author_name: item.authorName, title: item.title[0], title_en: item.title[1],
      content: item.body[0], content_en: item.body[1], image_url: item.image ?? null, is_popup_announcement: item.urgent, created_at: date(item.at),
    })),
    notification_reads: readRows,
    news_dismissals: Object.entries(state.dismissedNews).flatMap(([user, ids]) => ids.map(id => ({ user_id: user, news_id: id }))),
    project_votes: voteRows.filter(([id]) => uuid.test(id)).map(([id, user_id]) => ({ project_id: id, user_id })),
    orbita_sample_votes: voteRows.filter(([id]) => !uuid.test(id)).map(([sample_id, user_id]) => ({ sample_id, user_id })),
    profile_preferences: Object.entries(state.preferences).map(([user_id, settings]) => ({
      user_id, language: settings.language ?? "ru", theme: settings.theme ?? "light",
    })),
    project_check_items: Object.entries(state.checks).flatMap(([key, items]) => {
      const [project_id, week] = key.split(":");
      return items.map(item_index => ({ project_id, week_number: Number(week) + 1, item_index }));
    }),
  };
}

type Row = Record<string, unknown>;
type Change = { action: "delete" | "upsert"; table: string; row: Row };
const primaryKeys = {
  profiles: ["id"], seasons: ["id"], projects: ["id"], team_requests: ["id"], project_members: ["id"],
  weekly_reports: ["project_id", "week_number"], notifications: ["id"], news: ["id"],
  notification_reads: ["user_id", "notification_id"], news_dismissals: ["user_id", "news_id"],
  project_votes: ["project_id", "user_id"], orbita_sample_votes: ["sample_id", "user_id"],
  profile_preferences: ["user_id"], project_check_items: ["project_id", "week_number", "item_index"],
} satisfies Record<keyof ReturnType<typeof records>, string[]>;

export async function commit(previous: State, next: State, invite?: InviteNote) {
  const oldRows = records(previous), newRows = records(next);
  const changes: Change[] = [];
  for (const table of Object.keys(primaryKeys) as (keyof typeof primaryKeys)[]) {
    const keys = primaryKeys[table];
    const pick = (row: Row) => Object.fromEntries(keys.map(key => [key, row[key]]));
    const keyOf = (row: Row) => JSON.stringify(pick(row));
    const before = new Map<string, Row>(oldRows[table].map(row => [keyOf(row), row]));
    for (const row of newRows[table]) {
      const key = keyOf(row), old = before.get(key);
      if (JSON.stringify(old) !== JSON.stringify(row)) {
        changes.push({ table, action: "upsert", row });
      }
      before.delete(key);
    }
    for (const row of before.values()) changes.push({ table, action: "delete", row: pick(row) });
  }
  for (const [project_id, entries] of Object.entries(next.feedback)) {
    for (const entry of entries.slice(previous.feedback[project_id]?.length ?? 0)) {
      changes.push({ table: "project_feedback", action: "upsert",
        row: { id: crypto.randomUUID(), project_id, author_id: entry.author, body: entry.body } });
    }
  }
  const result = await rpc<{ committed: boolean; removed_files?: string[] }>("orbita_commit",
    { p_revision: previous.revision, p_changes: changes, p_invite: invite ?? null });
  return result;
}
