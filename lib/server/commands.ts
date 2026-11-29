import type { Command } from "@/lib/commands";
import { moderateAccount, publishNews, removeSeason, requireAdmin, startSeason, updateSeason } from "@/lib/administration";
import { decideApplication, founderProject, manageMember, readNotices, sendApplication, sendInvite, toggleVote } from "@/lib/collaboration";
import { dmKey } from "@/lib/community";
import { SEED, WEEKS } from "@/lib/content";
import { seedSeason, validSeasonDate } from "@/lib/seasons";
import { accessOf, currentProjectCount, enrollmentOpen, isMember, normalizeHandle, PROJECT_LIMIT, projectTarget, publicURL, settleSeason, validHandle } from "@/lib/store";
import { cleanFiles, uploadImage, type Uploaded } from "./files";
import { Problem } from "./http";
import { assertActive, snapshot } from "./workspace";

import { commit, workspace, type InviteNote, type State } from "./relational";

function url(value?: string) {
  if (!value) return undefined;
  const resolved = publicURL(value);
  if (!resolved) throw new Problem("invalid-url");
  return resolved;
}

async function change(state: State, actor: string, command: Command, uploaded: Uploaded[]): Promise<{ state: State; id?: string; invite?: InviteNote }> {
  const me = assertActive(state, actor);
  switch (command.type) {
    case "preferences":
      return { state: { ...state, preferences: { ...state.preferences, [actor]: {
        ...state.preferences[actor], ...(command.language ? { language: command.language } : {}), ...(command.theme ? { theme: command.theme } : {}),
      } } } };
    case "profile": {
      const handle = normalizeHandle(command.telegram);
      if (!validHandle(handle) || handle.startsWith("orbita_demo_")) throw new Problem("handle");
      if (state.accounts.some(item => item.id !== actor && item.telegram === handle)) throw new Problem("handle", 409);
      const image = async (value: string | null | undefined, current?: string) => value === undefined ? current : value === null ? undefined : uploadImage(value, actor, uploaded);
      const avatar = await image(command.avatar, me.avatar);
      const banner = await image(command.banner, me.banner);
      return { state: { ...state, accounts: state.accounts.map(item => item.id === actor ? {
        ...item, name: command.name, telegram: handle, role: command.role, intent: command.intent,
        city: command.city, bio: command.bio, skills: [...new Set(command.skills)], avatar, banner,
      } : item) } };
    }
    case "createProject": {
      if (!enrollmentOpen(state) || state.season.id !== command.seasonId || currentProjectCount(state, actor) >= PROJECT_LIMIT) throw new Problem("enrollment", 409);
      const id = crypto.randomUUID();
      return { id, state: { ...state, projects: [...state.projects, {
        id, owner: actor, name: command.name, summary: command.summary, details: command.details, mvp: url(command.mvp), needs: command.needs,
        reports: [], seasonId: state.season.id, track: command.track,
      }] } };
    }
    case "editProject": {
      const target = founderProject(state, actor, command.project);
      return { state: { ...state, projects: state.projects.map(item => item.id === target.id ? {
        ...item, details: command.details, mvp: url(command.mvp),
      } : item) } };
    }
    case "checklist":
    case "report": {
      const project = state.projects.find(item => item.id === command.project);
      if (!project || !isMember(state, project, actor)) throw new Problem("forbidden", 403);
      if (command.type === "checklist") {
        if (command.week > project.reports.length || command.index >= WEEKS[command.week].checks.length) throw new Problem("invalid");
        const key = `${project.id}:${command.week}`;
        const previous = state.checks[key] ?? [];
        const next = command.checked ? [...new Set([...previous, command.index])] : previous.filter(item => item !== command.index);
        return { state: { ...state, checks: { ...state.checks, [key]: next } } };
      }
      if (command.week !== project.reports.length) throw new Problem("conflict", 409);
      const link = url(command.url)!;
      return { state: { ...state, projects: state.projects.map(item => item.id === project.id ? {
        ...item, reports: [...item.reports, { url: link, summary: command.summary, date: Date.now() }],
      } : item) } };
    }
    case "recruit": {
      const target = founderProject(state, actor, command.project);
      return { state: { ...state, projects: state.projects.map(item => item.id === target.id ? { ...item, recruiting: command.enabled } : item) } };
    }
    case "invite": {
      const next = sendInvite(state, actor, command.project, command.recipient, command.position);
      const key = dmKey(actor, command.recipient);
      const entry = next.notes[key]?.[0];
      if (!entry?.invitation) throw new Problem("invalid");
      return { state: { ...state, ...next, notes: {} }, invite: { actor, room: key, id: entry.id, request: entry.invitation } };
    }
    case "decide": {
      const next = decideApplication(state, actor, command.application, command.state);
      return { state: { ...state, ...(command.notice ? readNotices(next, actor, [command.notice]) : next) } };
    }
    case "apply":
      return { state: { ...state, ...sendApplication(state, actor, command.project, command.position, command.message) } };
    case "membership":
      return { state: { ...state, ...manageMember(state, actor, command.project, command.membership, command.action) } };
    case "vote":
      if (!projectTarget(state, command.project)) throw new Problem("not-found", 404);
      return { state: { ...state, ...toggleVote(state, actor, command.project) } };
    case "feedback": {
      const project = state.projects.find(item => item.id === command.project);
      if (!project || accessOf(me) === "member" || isMember(state, project, actor)) throw new Problem("forbidden", 403);
      return { state: { ...state, feedback: { ...state.feedback, [project.id]: [...(state.feedback[project.id] ?? []), { author: actor, body: command.message }] } } };
    }
    case "read":
      return { state: { ...state, ...readNotices(state, actor, command.ids) } };
    case "dismiss": {
      if (!state.news.some(item => item.urgent && item.id === command.news)) throw new Problem("not-found", 404);
      return { state: { ...state, dismissedNews: { ...state.dismissedNews, [actor]: [...new Set([...(state.dismissedNews[actor] ?? []), command.news])] } } };
    }
    case "publish": {
      requireAdmin(state, actor);
      const image = command.image ? await uploadImage(command.image, actor, uploaded, "news-images") : undefined;
      return { state: { ...state, ...publishNews(state, actor, { title: command.title, body: command.body, urgent: command.urgent, image }) } };
    }
    case "startSeason":
      return { state: { ...state, ...startSeason(state, actor, command.name, command.theme, command.description) } };
    case "statusSeason":
      return { state: { ...state, ...updateSeason(state, actor, { ...state.season, id: command.id, status: command.status }) } };
    case "editSeason": {
      if (!validSeasonDate(command.start) || !validSeasonDate(command.finale) || command.start > command.finale ||
          (command.nextOpen && !validSeasonDate(command.nextOpen))) throw new Problem("invalid");
      const current = state.season;
      return { state: { ...state, ...updateSeason(state, actor, {
        ...current, id: command.id, name: command.name, theme: command.theme, description: command.description,
        status: command.status, nextOpen: command.nextOpen,
        start: current.endsAt ? current.start : command.start, finale: current.endsAt ? current.finale : command.finale,
      }) } };
    }
    case "deleteSeason": {
      const next = removeSeason(state, actor, command.id, SEED.filter(item => seedSeason(item.id) === command.id).map(item => item.id));
      return { state: { ...state, ...next } };
    }
    case "moderate":
      return { state: { ...state, ...moderateAccount(state, actor, command.user, command) } };
  }
}

const domainErrors = new Set(["account", "founder", "admin", "fields", "season", "handle", "last-admin", "membership", "decision", "invite", "application"]);

export async function execute(actor: string, command: Command) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const uploaded: Uploaded[] = [];
    try {
      const raw = await workspace();
      const state = { ...raw, ...settleSeason(raw), session: actor };
      const next = await change(state, actor, command, uploaded);
      const result = await commit(raw, next.state, next.invite);
      if (!result.committed) {
        await cleanFiles(uploaded);
        continue;
      }
      await cleanFiles((result.removed_files ?? []).map(path => ({ bucket: "chat-files", path })));
      return { db: snapshot(next.state, actor), id: next.id };
    } catch (error) {
      // If the commit's outcome is unknown, it may still reference the uploaded assets.
      if (error instanceof Problem || (error instanceof Error && domainErrors.has(error.message))) await cleanFiles(uploaded);
      if (error instanceof Error && domainErrors.has(error.message)) {
        throw new Problem(error.message, ["account", "founder", "admin"].includes(error.message) ? 403 : 409);
      }
      throw error;
    }
  }
  throw new Problem("conflict", 409);
}
