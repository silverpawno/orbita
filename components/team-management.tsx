"use client";

import { Crown, MailPlus, Shield, Users } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { applicationPosition, canInvite } from "@/lib/collaboration";
import { canRecruit, normalizeHandle, POSITIONS, POSITION_LABELS, recruits, TEAM_LIMIT, type Application, type Position, type Project } from "@/lib/store";
import { Avatar, ProfileName } from "./profile";
import { Dialog, useOrbita } from "./provider";

export function PositionOptions() {
  const { local } = useOrbita();
  return <>{POSITIONS.map(position => <option key={position} value={position}>{local(POSITION_LABELS[position])}</option>)}</>;
}

export function TeamManagement({ project }: { project: Project }) {
  const { db, user, t, local, mutate, flash } = useOrbita();
  const [error, setError] = useState("");
  const [kick, setKick] = useState<Application | null>(null);
  const usersId = useId();
  if (!user || project.owner !== user.id) return null;
  const founder = user;
  const members = db.applications.filter(app => app.projectId === project.id && app.state === "accepted");
  const pending = db.applications.filter(app => app.projectId === project.id && app.state === "pending");
  const options = db.accounts.filter(person => canInvite(db, project, person.id));
  const open = canRecruit(db, project.seasonId);
  const full = members.length + 1 >= TEAM_LIMIT;

  async function setRecruiting(checked: boolean) {
    try {
      await mutate({ type: "recruit", project: project.id, enabled: checked });
      setError("");
    } catch {
      setError(t("Не удалось обновить набор в команду.", "Could not update team recruitment."));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const handle = normalizeHandle(String(form.get("handle") ?? ""));
    const position = form.get("position") as Position;
    try {
      const recipient = db.accounts.find(item => item.telegram === handle);
      if (!recipient) throw new Error("recipient");
      await mutate({ type: "invite", project: project.id, recipient: recipient.id, position });
      formElement.reset();
      setError("");
      flash(t("Приглашение отправлено.", "Invitation sent."));
    } catch (failure) {
      setError(failure instanceof Error && failure.message === "recipient"
        ? t("Не нашли зарегистрированного участника с таким ником.", "No registered participant has that username.")
        : t("Приглашение недоступно. Проверь статус потока, наличие места и предыдущие заявки.", "This invitation is unavailable. Check the season, team capacity, and existing requests."));
    }
  }

  async function update(app: Application, action: Position | "removed") {
    try {
      await mutate({ type: "membership", project: project.id, membership: app.id, action });
      setKick(null);
      setError("");
      flash(action === "removed" ? t("Участник исключён из команды.", "Participant removed from the team.") : t("Должность обновлена.", "Position updated."));
    } catch {
      setError(t("Не удалось изменить состав команды.", "Could not update the team."));
    }
  }

  async function decide(app: Application, accept: boolean) {
    try {
      await mutate({ type: "decide", application: app.id, state: accept ? "accepted" : "declined" });
      setError("");
      flash(accept ? t("Участник добавлен в команду.", "Participant added to the team.") : t("Заявка отклонена.", "Application declined."));
    } catch {
      setError(t("Не удалось обработать заявку. Проверь, открыт ли набор и есть ли место.", "Could not process the application. Check enrollment and team capacity."));
    }
  }

  return <section className="team-management" aria-label={t("Управление командой", "Team management")}>
    <header><span className="section-icon"><Users size={20} aria-hidden /></span><div><h2>{t("Управление командой", "Team management")}</h2><p className="hint">{project.name} · {members.length + 1}/{TEAM_LIMIT}</p></div></header>
    <label className="check-row recruitment-check"><input type="checkbox" checked={recruits(project)} onChange={event => setRecruiting(event.target.checked)} />
      {t("Принимать заявки из рейтинга", "Accept applications from the rankings")}</label>
    <form className="team-invite form" onSubmit={submit}>
      <label>{t("Пригласить по @username", "Invite by @username")}<input placeholder="@username" name="handle" list={usersId} autoComplete="off" required maxLength={33} disabled={!open || full} />
        <datalist id={usersId}>{options.map(person => <option key={person.id} value={`@${person.telegram}`}>{person.name}</option>)}</datalist>
      </label>
      <label>{t("Должность", "Position")}<select name="position" disabled={!open || full}><PositionOptions /></select></label>
      <button type="submit" className="button primary" disabled={!open || full}><MailPlus size={16} aria-hidden />{t("Отправить приглашение", "Send invitation")}</button>
    </form>
    {error && !kick && <p className="error" role="alert">{error}</p>}
    {!open && <p className="hint">{t("Приглашения доступны во время открытого набора текущего сезона.", "Invitations are available during open enrollment in the current season.")}</p>}
    <ul className="member-list">
      <li><Avatar profile={founder} /><div className="member-person"><ProfileName profile={founder} /><span className="hint">@{founder.telegram}</span></div>
        <span className="founder-badge"><Crown size={14} aria-hidden />{t("Основатель", "Founder")}</span></li>
      {members.map(app => {
        const person = db.accounts.find(item => item.id === app.applicantId);
        if (!person) return null;
        return <li key={app.id}><Avatar profile={person} /><div className="member-person"><ProfileName profile={person} /><span className="hint">@{person.telegram}</span></div>
          <select className="position-select" aria-label={t(`Должность @${person.telegram}`, `Position for @${person.telegram}`)} value={applicationPosition(db, app)}
            onChange={event => update(app, event.target.value as Position)}><PositionOptions /></select>
          <button type="button" className="button outline danger" onClick={() => { setError(""); setKick(app); }}>{t("Исключить", "Remove")}</button>
        </li>;
      })}
    </ul>

    <div className="team-requests">
      <h3>{t("Входящие заявки", "Incoming applications")}</h3>
      {pending.filter(app => !app.invitation).map(app => {
        const person = db.accounts.find(item => item.id === app.applicantId);
        return person && <article className="team-request" key={app.id}>
          <div><div><ProfileName profile={person} /> <span className="hint">@{person.telegram} · {local(POSITION_LABELS[applicationPosition(db, app)])}</span></div><p>{app.message}</p></div>
          <div className="actions"><button type="button" className="button primary" disabled={!open || full || Boolean(person.blocked)} onClick={() => decide(app, true)}>{t("Принять", "Accept")}</button>
            <button type="button" className="button outline" onClick={() => decide(app, false)}>{t("Отклонить", "Decline")}</button></div>
        </article>;
      })}
      {!pending.some(app => !app.invitation) && <p className="hint">{t("Нет новых заявок.", "No pending applications.")}</p>}
      {pending.some(app => app.invitation) && <div className="sent-invites">
        <h3>{t("Приглашения ожидают ответа", "Invitations awaiting a reply")}</h3>
        <ul>{pending.filter(app => app.invitation).map(app => {
          const person = db.accounts.find(item => item.id === app.applicantId);
          return <li key={app.id}>{person ? `@${person.telegram}` : t("Демо-участник", "Demo participant")} · {local(POSITION_LABELS[applicationPosition(db, app)])}</li>;
        })}</ul>
      </div>}
    </div>
    {kick && <Dialog title={t("Исключить из команды?", "Remove from the team?")} close={() => setKick(null)}>
      <div className="form">
        <p>{t("Участник потеряет доступ к кабинету и чату проекта. Уже сданные отчёты останутся у команды.", "The participant will lose access to the project workspace and chat. Submitted reports will stay with the team.")}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions"><button type="button" className="button danger-solid" onClick={() => update(kick, "removed")}><Shield size={16} aria-hidden />{t("Да, исключить", "Remove participant")}</button>
          <button type="button" className="button outline" onClick={() => setKick(null)}>{t("Отмена", "Cancel")}</button></div>
      </div>
    </Dialog>}
  </section>;
}
