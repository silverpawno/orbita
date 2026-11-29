import type { User } from "@supabase/supabase-js";
import { accessOf, isMember, settleSeason, type Database } from "@/lib/store";
import { auth } from "./connections";
import { Problem } from "./http";
import { rpc } from "./rpc";
import type { State } from "./relational";
export { workspace } from "./relational";

export async function actor(required = true) {
  const client = await auth();
  const result = await client.auth.getUser();
  const user = result.data.user;
  if (!user || !user.email_confirmed_at) {
    if (result.error && (result.error.status ?? 0) >= 500) throw result.error;
    if (required) throw new Problem("unauthenticated", 401);
    return null;
  }
  return user;
}

export async function syncProfile(user: User) {
  const configured = process.env.ORBITA_ADMIN_EMAIL?.trim().toLowerCase();
  if (configured && user.email_confirmed_at && user.email?.toLowerCase() === configured) {
    await rpc("orbita_bootstrap_admin", { p_user: user.id, p_email: configured });
  }
}

export function assertActive(state: Pick<Database, "accounts">, id: string) {
  const person = state.accounts.find(item => item.id === id);
  if (!person) throw new Problem("unauthenticated", 401);
  if (person.blocked) throw new Problem("account-blocked", 403);
  return person;
}

export function snapshot(state: State, actorId: string | null): Database {
  const settled = settleSeason(state);
  const me = settled.accounts.find(item => item.id === actorId);
  const active = me && !me.blocked ? me : undefined;
  const admin = active && accessOf(active) === "admin";
  const owned = new Set(settled.projects.filter(project => project.owner === active?.id).map(project => project.id));
  const joined = new Set(settled.projects.filter(project => active && isMember(settled, project, active.id)).map(project => project.id));
  const preferences = active ? state.preferences[active.id] : undefined;
  const filterProjectKeys = <T>(values: Record<string, T>, key: (id: string) => string) =>
    Object.fromEntries(Object.entries(values).filter(([id]) => joined.has(key(id))));
  return {
    version: 4,
    language: preferences?.language ?? "ru", theme: preferences?.theme ?? "light",
    session: me?.id ?? null,
    accounts: settled.accounts.filter(person => admin || !person.blocked || person.id === me?.id),
    projects: settled.projects,
    applications: settled.applications.flatMap(app => {
      if (app.applicantId === active?.id || owned.has(app.projectId)) return [app];
      return app.state === "accepted" ? [{ ...app, message: "", invitation: undefined }] : [];
    }),
    votes: Object.fromEntries(Object.entries(settled.votes).map(([id, votes]) =>
      [id, votes.map((voter, index) => voter === active?.id ? voter : `vote-${index}`)])),
    checks: filterProjectKeys(settled.checks, key => key.split(":")[0]),
    feedback: filterProjectKeys(settled.feedback, key => key),
    season: settled.season, pastSeasons: settled.pastSeasons, notes: {}, seen: {},
    notices: active ? settled.notices.filter(note => note.to === active.id || note.to === null) : [],
    noticeReads: active ? { [active.id]: settled.noticeReads[active.id] ?? [] } : {},
    news: settled.news,
    dismissedNews: active ? { [active.id]: settled.dismissedNews[active.id] ?? [] } : {},
  };
}
