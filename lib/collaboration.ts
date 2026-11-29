import { dmKey } from "./community";
import { canJoin, canRecruit, POSITIONS, positionFor, recruits, type Application, type Database, type Notice, type Position, type Project } from "./store";

export function activeAccount(db: Database, id: string) {
  const account = db.accounts.find(person => person.id === id && db.session === id && !person.blocked);
  if (!account) throw new Error("account");
  return account;
}

export function founderProject(db: Database, actor: string, id: string): Project {
  activeAccount(db, actor);
  const project = db.projects.find(item => item.id === id && item.owner === actor);
  if (!project) throw new Error("founder");
  return project;
}

type NewNotice = Notice extends infer Event ? Event extends Notice ? Omit<Event, "id" | "at"> : never : never;

export function addNotice(db: Database, notice: NewNotice): Database {
  return { ...db, notices: [{ ...notice, id: crypto.randomUUID(), at: Date.now() }, ...db.notices] };
}

export const noticesFor = (db: Database, user: string) =>
  db.notices.filter(notice => notice.to === user || notice.to === null).sort((a, b) => b.at - a.at);

export const noticeIsRead = (db: Database, user: string, notice: Notice) => (db.noticeReads[user] ?? []).includes(notice.id);

export function readNotices(db: Database, user: string, ids: string[]) {
  activeAccount(db, user);
  const visible = new Set(noticesFor(db, user).map(note => note.id));
  return { ...db, noticeReads: { ...db.noticeReads, [user]: [...new Set([...(db.noticeReads[user] ?? []), ...ids.filter(id => visible.has(id))])] } };
}

export const isCurrentApplication = (app: Application) => app.state === "pending" || app.state === "accepted";
const duplicate = (db: Database, project: string, user: string) =>
  db.applications.some(app => app.projectId === project && app.applicantId === user && isCurrentApplication(app));

export const applicationPosition = (db: Database, app: Application) => app.position ?? positionFor(db.accounts.find(account => account.id === app.applicantId)?.role);

export function sendInvite(db: Database, founder: string, projectId: string, recipient: string, position: Position, demo = false) {
  const project = founderProject(db, founder, projectId);
  const account = db.accounts.find(item => item.id === recipient);
  if ((!account && !demo) || account?.blocked || !canJoin(db, project, recipient) ||
    duplicate(db, projectId, recipient) || !POSITIONS.includes(position)) throw new Error("invite");
  const app: Application = { id: crypto.randomUUID(), projectId, applicantId: recipient, invitation: true, message: "", state: "pending", position };
  const thread = dmKey(founder, recipient);
  const next: Database = {
    ...db, applications: [...db.applications, app],
    notes: { ...db.notes, [thread]: [...(db.notes[thread] ?? []), {
      id: crypto.randomUUID(), author: founder, body: "", at: Date.now(), invitation: app.id,
    }] },
  };
  return account ? addNotice(next, { to: recipient, kind: "invite", from: founder, application: app.id, name: project.name }) : next;
}

export function sendApplication(db: Database, applicant: string, projectId: string, position: Position, message: string) {
  activeAccount(db, applicant);
  const project = db.projects.find(item => item.id === projectId);
  if (!project || !recruits(project) || db.accounts.some(account => account.id === project.owner && account.blocked) || !canJoin(db, project, applicant) || duplicate(db, projectId, applicant) ||
      !POSITIONS.includes(position) || !message.trim() || message.length > 220) throw new Error("application");
  const app: Application = { id: crypto.randomUUID(), projectId, applicantId: applicant, message: message.trim(), position, state: "pending" };
  return addNotice({ ...db, applications: [...db.applications, app] }, { to: project.owner, kind: "application", from: applicant, application: app.id, name: project.name });
}

export function decideApplication(db: Database, actor: string, id: string, state: "accepted" | "declined") {
  activeAccount(db, actor);
  const app = db.applications.find(item => item.id === id);
  const project = db.projects.find(item => item.id === app?.projectId);
  if (!app || !project || app.state !== "pending" || (app.invitation ? app.applicantId !== actor : project.owner !== actor) ||
    (state === "accepted" && (!canJoin(db, project, app.applicantId) || db.accounts.some(account => account.id === project.owner && account.blocked)))) throw new Error("decision");
  const position = applicationPosition(db, app);
  const next = { ...db, applications: db.applications.map(item => item.id === id ? { ...item, state, position } : item) };
  return addNotice(next, {
    to: app.invitation ? project.owner : app.applicantId, kind: "membership", change: state,
    project: project.id, name: project.name, position, about: app.applicantId,
  });
}

export function manageMember(db: Database, founder: string, projectId: string, membership: string, action: Position | "removed") {
  const project = founderProject(db, founder, projectId);
  const app = db.applications.find(item => item.id === membership && item.projectId === projectId && item.state === "accepted" && item.applicantId !== founder);
  if (!app || (action !== "removed" && !POSITIONS.includes(action))) throw new Error("membership");
  if (action === applicationPosition(db, app)) return db;
  const updated: Application = action === "removed" ? { ...app, state: "removed" } : { ...app, position: action };
  return addNotice({ ...db, applications: db.applications.map(item => item.id === membership ? updated : item) }, {
    to: app.applicantId, kind: "membership", change: action === "removed" ? "removed" : "position",
    project: projectId, name: project.name, position: updated.position, about: app.applicantId,
  });
}

export function toggleVote(db: Database, actor: string, project: string) {
  activeAccount(db, actor);
  const voters = db.votes[project] ?? [];
  const removing = voters.includes(actor);
  const next = { ...db, votes: { ...db.votes, [project]: removing ? voters.filter(id => id !== actor) : [...voters, actor] } };
  const target = db.projects.find(item => item.id === project);
  if (removing || !target || target.owner === actor ||
      db.notices.some(note => note.kind === "vote" && note.project === project && note.from === actor)) return next;
  return addNotice(next, { to: target.owner, kind: "vote", from: actor, project, name: target.name });
}

export const canInvite = (db: Database, project: Project, recipient: string) =>
  canRecruit(db, project.seasonId) && canJoin(db, project, recipient) && !duplicate(db, project.id, recipient);
