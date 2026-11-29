"use client";

import Link from "next/link";
import { Bell, CalendarDays, CheckCheck, Heart, MailPlus, UserRoundPlus, Users, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { applicationPosition, noticeIsRead, noticesFor } from "@/lib/collaboration";
import { STATUS_LABELS } from "@/lib/seasons";
import { POSITION_LABELS, type Notice } from "@/lib/store";
import { useOrbita } from "./provider";

const FILTERS = ["all", "invite", "application", "activity"] as const;

export function Notifications() {
  const { db, user, t, mutate, flash } = useOrbita();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<typeof FILTERS[number]>("all");
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && wrapper.current?.contains(document.activeElement)) {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (!user) return null;
  const userId = user.id;
  const notices = noticesFor(db, userId);
  const unread = notices.filter(item => !noticeIsRead(db, userId, item));
  const visible = notices.filter(item => filter === "all" || filter === item.kind ||
    (filter === "activity" && item.kind !== "application" && item.kind !== "invite"));
  const labels = { all: t("Все", "All"), invite: t("Приглашения", "Invitations"), application: t("Заявки", "Applications"), activity: t("Активность", "Activity") };

  async function mark(ids: string[]) {
    if (!ids.length) return;
    try { await mutate({ type: "read", ids }); }
    catch { flash(t("Не удалось отметить уведомление.", "Could not mark notifications as read.")); }
  }

  return <div className="notifications" ref={wrapper}>
    <button type="button" className="notification-trigger" aria-controls={id} aria-expanded={open} ref={trigger}
      aria-label={unread.length ? t(`Уведомления: ${unread.length} непрочитанных`, `Notifications: ${unread.length} unread`) : t("Уведомления", "Notifications")}
      title={t("Уведомления", "Notifications")} onClick={() => setOpen(value => !value)}>
      <Bell size={19} aria-hidden />{unread.length > 0 && <span className="notification-count">{Math.min(unread.length, 99)}{unread.length > 99 ? "+" : ""}</span>}
    </button>
    {open && <section id={id} className="notification-panel" aria-label={t("Уведомления", "Notifications")}>
      <header><h2>{t("Уведомления", "Notifications")}</h2><div className="actions">
        <button type="button" disabled={!unread.length} className="text-link" onClick={() => mark(unread.map(item => item.id))}><CheckCheck size={16} aria-hidden />{t("Прочитать все", "Mark all as read")}</button>
        <button type="button" className="icon-button" aria-label={t("Закрыть уведомления", "Close notifications")} onClick={() => { setOpen(false); trigger.current?.focus(); }}><X size={16} aria-hidden /></button>
      </div></header>
      <div className="segments notification-filters" aria-label={t("Фильтр уведомлений", "Notification filters")}>
        {FILTERS.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{labels[item]}</button>)}
      </div>
      {visible.length ? <ol className="notification-list">{visible.map(note => <NotificationRow key={note.id} note={note} mark={() => mark([note.id])} close={() => setOpen(false)} />)}</ol>
        : <p className="notification-empty hint">{t("Здесь пока ничего нет.", "Nothing here yet.")}</p>}
    </section>}
  </div>;
}

function NotificationRow({ note, mark, close }: { note: Notice; mark: () => void; close: () => void }) {
  const { db, user, t, local, mutate, flash } = useOrbita();
  const app = "application" in note ? db.applications.find(item => item.id === note.application) : undefined;
  const project = app ? db.projects.find(item => item.id === app.projectId) : "project" in note ? db.projects.find(item => item.id === note.project) : undefined;
  const name = project?.name ?? local(note.kind === "season" ? note.name : [note.name, note.name]);
  const from = "from" in note ? db.accounts.find(item => item.id === note.from) : undefined;
  const actor = from ? `@${from.telegram}` : t("Участник", "A participant");
  const position = app ? local(POSITION_LABELS[applicationPosition(db, app)]) : note.kind === "membership" && note.position ? local(POSITION_LABELS[note.position]) : "";
  const Icon = note.kind === "vote" ? Heart : note.kind === "invite" ? MailPlus : note.kind === "application" ? UserRoundPlus : note.kind === "season" ? CalendarDays : Users;
  let text: string;
  switch (note.kind) {
    case "vote":
      text = t(`${actor} поддержал ваш проект «${name}».`, `${actor} supported your project “${name}”.`); break;
    case "invite":
      text = t(`Основатель ${actor} приглашает вас в «${name}»${position ? ` · ${position}` : ""}.`, `Founder ${actor} invited you to “${name}”${position ? ` · ${position}` : ""}.`); break;
    case "application":
      text = t(`${actor} хочет вступить в «${name}»${position ? ` · ${position}` : ""}.`, `${actor} applied to “${name}”${position ? ` · ${position}` : ""}.`); break;
    case "season":
      text = note.action === "started" ? t(`Стартовал сезон «${name}». Набор открыт.`, `“${name}” has started. Enrollment is open.`)
        : note.action === "deleted" ? t(`Сезон «${name}» удалён.`, `“${name}” was deleted.`)
          : t(`«${name}»: ${local(STATUS_LABELS[note.status ?? "closed"])}.`, `“${name}”: ${local(STATUS_LABELS[note.status ?? "closed"])}.`); break;
    case "membership": {
      const subject = db.accounts.find(item => item.id === note.about);
      text = note.change === "removed" ? t(`Ваше участие в «${name}» завершено основателем.`, `The founder removed you from “${name}”.`)
        : note.change === "position" ? t(`В «${name}» обновлена ваша роль: ${position}.`, `Your role in “${name}” is now ${position}.`)
          : note.about !== user?.id && subject ? t(`@${subject.telegram} ${note.change === "accepted" ? "принял" : "отклонил"} приглашение в «${name}».`, `@${subject.telegram} ${note.change} the invitation to “${name}”.`)
            : t(`Ваша заявка в «${name}» ${note.change === "accepted" ? "принята" : "отклонена"}.`, `Your application to “${name}” was ${note.change}.`);
      break;
    }
  }
  const unread = user && !noticeIsRead(db, user.id, note);
  const actionable = app?.state === "pending" && project;
  const date = new Intl.DateTimeFormat(db.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Qyzylorda" });

  async function respond(state: "accepted" | "declined") {
    if (!user || !app) return;
    try {
      await mutate({ type: "decide", application: app.id, state, notice: note.id });
      flash(state === "accepted" ? t("Участие подтверждено.", "Membership confirmed.") : t("Ответ сохранён.", "Response saved."));
    } catch {
      flash(t("Не удалось принять решение. Проверь статус сезона и наличие свободного места.", "Could not respond. Check the season status and team capacity."));
    }
  }

  return <li className={`notification-row${unread ? " is-unread" : ""}`}>
    <span className="notification-symbol"><Icon size={16} aria-hidden /></span>
    <div><p>{text}</p>
      {note.kind === "application" && app?.message && <blockquote>{app.message}</blockquote>}
      <div className="notification-meta">{note.at > 0 && <time dateTime={new Date(note.at).toISOString()}>{date.format(note.at)}</time>}
        {project && <Link className="text-link" href={`/project/?id=${project.id}`} onClick={() => { if (unread) mark(); close(); }}>{t("К проекту", "View project")}</Link>}
        {unread && <button className="text-link" type="button" onClick={mark}>{t("Прочитано", "Mark as read")}</button>}
      </div>
      {actionable ? <div className="actions notification-action">
        <button type="button" className="button primary" onClick={() => respond("accepted")}>{note.kind === "application" ? t("Принять в команду", "Accept into team") : t("Принять", "Accept")}</button>
        <button type="button" className="button outline" onClick={() => respond("declined")}>{note.kind === "application" ? t("Отказать", "Reject") : t("Отклонить", "Decline")}</button>
      </div> : app && <span className="status-pill">{app.state === "accepted" ? t("Принято", "Accepted") : app.state === "removed" ? t("Участие завершено", "Membership ended") : t("Отклонено", "Declined")}</span>}
    </div>
  </li>;
}
