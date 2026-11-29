"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, MessageCircle, Paperclip, Send, UserPlus, Users, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog, useOrbita } from "./provider";
import { applicationPosition, canInvite } from "@/lib/collaboration";
import { PositionOptions } from "./team-management";
import { AttachmentView, uploadError, useBlobURL } from "./media";
import { Avatar, ProfileName, RoleIcon } from "./profile";
import { directory, dmKey, messageHref, teamHref, teamKey, welcomeNotes } from "@/lib/community";
import { accessOf, isMember, memberProjects, POSITION_LABELS, type Position, type Attachment, type Note, type Profile, type Project } from "@/lib/store";

import { loadMessages, readMessages, sendMessage, ApiError } from "@/lib/api";
import { CHAT_IMAGE, checkSize, formatBytes, isPhoto, optimizeImage } from "@/lib/media";

type PendingFile = Pick<Attachment, "kind" | "name"> & { blob: Blob };

type Person = ReturnType<typeof directory>[number];
type Thread = { key: string; href: string; last?: Note; unread: number; welcome: Note[] } & (
  { kind: "direct"; person: Person } | { kind: "team"; project: Project }
);

export function Messages() {
  const { db, user, ready, t, local, openAuth, threads: summaries } = useOrbita();
  const params = useSearchParams();
  const [filter, setFilter] = useState<"all" | "direct" | "team">("all");
  const [contacts, setContacts] = useState(false);
  const withHandle = params.get("with");
  const withTeam = params.get("team");

  if (!ready) return <main className="wrap page-space"><p>{t("Открываем сообщения…", "Opening messages…")}</p></main>;
  if (!user) return <main className="wrap page-space"><div className="preview-sheet">
    <MessageCircle size={28} aria-hidden /><h1>{t("Сообщения", "Messages")}</h1>
    <p>{t("Войди, чтобы переписываться с участниками и открыть чаты своих команд.", "Sign in to message participants and open your team chats.")}</p>
    <button className="button primary" type="button" onClick={() => openAuth(false, withHandle ? messageHref(withHandle) : "/messages/")}>{t("Войти / Регистрация", "Sign in / Sign up")}</button>
  </div></main>;

  const people = directory(db, local);
  const peers = people.filter(person => person.id !== user.id);
  const activePerson = peers.find(person => person.telegram === withHandle);
  const projects = memberProjects(db, user.id);
  const activeProject = projects.find(project => project.id === withTeam);
  const activeKey = activePerson ? dmKey(user.id, activePerson.id) : activeProject ? teamKey(activeProject.id) : undefined;
  const index = new Map(summaries.map(item => [item.key, item]));
  const threadSummary = (key: string, welcome: Note[]) => ({
    key, last: index.get(key)?.last ?? welcome.at(-1), unread: index.get(key)?.unread ?? 0, welcome,
  });
  const threads: Thread[] = [
    ...peers.map(person => {
      const key = dmKey(user.id, person.id);
      return { kind: "direct" as const, ...threadSummary(key, welcomeNotes(user, person.id, local)), href: messageHref(person.telegram), person };
    }).filter(thread => thread.last || thread.key === activeKey),
    ...projects.map(project => ({
      kind: "team" as const, ...threadSummary(teamKey(project.id), []), href: teamHref(project.id), project,
    })),
  ];
  threads.sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0));
  const active = threads.find(thread => thread.key === activeKey);
  const visible = threads.filter(thread => filter === "all" || filter === thread.kind || active?.key === thread.key);
  const dateTime = new Intl.DateTimeFormat(db.language === "ru" ? "ru-RU" : "en-GB", { hour: "2-digit", minute: "2-digit" });

  return <main className="wrap page-space messenger-page">
    <header className="section-heading messenger-title">
      <div><p className="eyebrow">ORBITA</p><h1>{t("Сообщения", "Messages")}</h1><p>{t("Личная переписка и чаты твоих проектов.", "Direct messages and project team chats.")}</p></div>
      <button className="button outline" type="button" onClick={() => setContacts(true)}><MessageCircle size={17} aria-hidden />{t("Новый диалог", "New conversation")}</button>
    </header>
    <div className={`messenger${active ? " has-thread" : ""}`}>
      <aside className="thread-list" aria-label={t("Список диалогов", "Conversations")}>
        <div className="segments conversation-filters">
          {(["all", "direct", "team"] as const).map(item => <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>
            {item === "all" ? t("Все", "All") : item === "direct" ? t("Личные", "Direct") : t("Команды", "Teams")}
          </button>)}
        </div>
        {visible.length ? <ul>{visible.map(thread => {
          const name = thread.kind === "direct" ? thread.person.name : thread.project.name;
          const { last, unread } = thread;
          return <li key={thread.key}><Link href={thread.href} scroll={false} className="thread-link" aria-current={active?.key === thread.key ? "page" : undefined}>
            {thread.kind === "team" ? <span className="avatar thread-avatar" aria-hidden><Users size={19} /></span> : <Avatar profile={thread.person} className="thread-avatar" />}
            <div className="thread-line">
              <span className={thread.kind === "direct" ? `thread-name ${accessOf(thread.person)}` : "thread-name"}>
                {name}{thread.kind === "direct" && <RoleIcon profile={thread.person} />}
              </span>
              <span className="thread-excerpt">{last?.invitation ? t("Приглашение в проект", "Project invitation") : last?.body || last?.attachment?.name || t("Пока без сообщений", "No messages yet")}</span>
            </div>
            <div className="thread-side">
              {last && <time dateTime={new Date(last.at).toISOString()}>{dateTime.format(last.at)}</time>}
              {unread > 0 && <span className="unread-badge" aria-label={t(`${unread} новых`, `${unread} unread`)}>{unread}</span>}
            </div>
          </Link></li>;
        })}</ul> : <p className="hint inbox-empty">{t("Здесь пока нет диалогов.", "No conversations here yet.")}</p>}
      </aside>

      {active ? <Conversation key={active.key} thread={active} user={user} people={people} />
        : <div className="conversation-empty"><MessageCircle size={37} aria-hidden /><h2>{withHandle || withTeam ? t("Чат недоступен", "Conversation unavailable") : t("Выбери диалог", "Choose a conversation")}</h2>
          <p>{t("Открой переписку из списка или начни новый диалог.", "Open an existing conversation or start a new one.")}</p></div>}
    </div>
    {contacts && <Dialog title={t("Новый диалог", "New conversation")} close={() => setContacts(false)}>
      <ul className="contact-list">{peers.map(person => <li key={person.id}><Link href={messageHref(person.telegram)} className="contact-link" onClick={() => { setContacts(false); setFilter("all"); }}>
        <Avatar profile={person} /><span><strong>{person.name}</strong><small>@{person.telegram}</small></span><RoleIcon profile={person} />
      </Link></li>)}</ul>
    </Dialog>}
  </main>;
}

function Conversation({ thread, user, people }: { thread: Thread; user: Profile; people: Person[] }) {
  const { db, t, local, mutate, flash, refreshThreads } = useOrbita();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<PendingFile>();
  const [working, setWorking] = useState(false);
  const locked = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const preview = useBlobURL(pending?.kind === "photo" ? pending.blob : undefined);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const { key } = thread;
  const [history, setHistory] = useState<Note[]>([]);
  const [oldest, setOldest] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [paging, setPaging] = useState(false);
  const lastCursor = history.at(-1)?.cursor;
  const head = thread.last?.cursor;
  const syncError = useRef(false);
  const scrollMode = useRef<"bottom" | number>("bottom");
  const acknowledged = useRef<string | undefined>(undefined);
  const sendId = useRef<string | undefined>(undefined);
  const projectChoices = thread.kind === "direct" && !thread.person.sample
    ? db.projects.filter(project => project.owner === user.id && canInvite(db, project, thread.person.id)) : [];

  function merge(current: Note[], next: Note[]) {
    const unique = new Map([...current, ...next].map(note => [note.id, note]));
    return [...unique.values()].sort((a, b) => {
      const left = BigInt(a.cursor ?? 0), right = BigInt(b.cursor ?? 0);
      return left === right ? 0 : left < right ? -1 : 1;
    });
  }

  useEffect(() => {
    if (loaded && (!head || lastCursor === head || (lastCursor && BigInt(lastCursor) > BigInt(head)))) return;
    let cancelled = false;
    const update = async () => {
      try {
        const page = await loadMessages(key, loaded && lastCursor ? { after: lastCursor } : undefined);
        if (cancelled) return;
        syncError.current = false;
        if (!loaded) setOldest(page.before);
        if (loaded && !lastCursor && page.before) setOldest(page.before);
        if (page.items.length) {
          scrollMode.current = "bottom";
          setHistory(current => merge(current, page.items));
        }
        setLoaded(true);
      } catch {
        if (cancelled) return;
        if (!syncError.current) flash(t("Не удалось загрузить переписку.", "Could not load the conversation."));
        syncError.current = true;
      }
    };
    void update();
    const retry = window.setInterval(update, 10_000);
    return () => { cancelled = true; window.clearInterval(retry); };
    // Only a new room, inbox cursor, or history cursor requires fetching messages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, head, lastCursor, loaded]);

  useEffect(() => {
    const element = scroll.current;
    if (element) element.scrollTop = scrollMode.current === "bottom" ? element.scrollHeight : Math.max(0, element.scrollHeight - scrollMode.current);
    scrollMode.current = "bottom";
  }, [history]);

  useEffect(() => {
    if (!lastCursor || !thread.unread || acknowledged.current === lastCursor || document.visibilityState !== "visible") return;
    acknowledged.current = lastCursor;
    void readMessages(key, lastCursor).then(refreshThreads, () => { acknowledged.current = undefined; });
  }, [key, lastCursor, thread.unread, refreshThreads]);

  async function older() {
    if (!oldest || paging) return;
    setPaging(true);
    try {
      const page = await loadMessages(key, { before: oldest });
      const element = scroll.current;
      if (element) scrollMode.current = element.scrollHeight - element.scrollTop;
      setOldest(page.before);
      setHistory(current => merge(current, page.items));
    } catch {
      setError(t("Не удалось загрузить старые сообщения.", "Could not load older messages."));
    } finally { setPaging(false); }
  }

  async function attach(file?: File) {
    if (!file || locked.current) return;
    locked.current = true;
    setWorking(true);
    setError("");
    try {
      checkSize(file);
      if (isPhoto(file)) {
        const blob = await optimizeImage(file, CHAT_IMAGE);
        const name = file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/webp" ? ".webp" : ".jpg");
        sendId.current = undefined;
        setPending({ kind: "photo", name, blob });
      } else {
        sendId.current = undefined;
        setPending({ kind: "file", name: file.name, blob: new Blob([file], { type: "application/octet-stream" }) });
      }
    } catch (failure) {
      setError(uploadError(failure, t));
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (locked.current || (!body && !pending)) return;
    locked.current = true;
    setWorking(true);
    try {
      const form = new FormData();
      if (!sendId.current) sendId.current = crypto.randomUUID();
      form.set("id", sendId.current);
      form.set("room", key);
      form.set("message", body);
      if (pending) {
        form.set("file", pending.blob, pending.name);
        form.set("photo", pending.kind === "photo" ? "1" : "0");
      }
      await sendMessage(form);
      sendId.current = undefined;
      setDraft("");
      setPending(undefined);
      setError("");
      void refreshThreads();
    } catch (error) {
      setError(error instanceof ApiError && error.code === "slow-down"
        ? t("Слишком много сообщений. Попробуй через минуту.", "Too many messages. Try again in a minute.")
        : t("Не удалось отправить сообщение. Проверь связь и доступ к чату.", "Could not send. Check your connection and access to this chat."));
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (thread.kind !== "direct") return;
    const person = thread.person;
    const form = new FormData(event.currentTarget);
    const id = String(form.get("project") ?? "");
    const position = form.get("position") as Position;
    try {
      await mutate({ type: "invite", project: id, recipient: person.id, position });
      setInviting(false);
      flash(t("Приглашение отправлено.", "Invitation sent."));
    } catch {
      setError(t("Не удалось отправить приглашение. Проверь, свободно ли место.", "Could not send the invitation. Check that a seat is open."));
    }
  }

  async function answer(id: string, state: "accepted" | "declined") {
    try {
      await mutate({ type: "decide", application: id, state });
      setError("");
      flash(state === "accepted" ? t("Ты в команде. Чат проекта открыт.", "You joined the team. The project chat is open.") : t("Приглашение отклонено.", "Invitation declined."));
    } catch {
      setError(t("Не удалось принять приглашение. Проверь лимит проектов и наличие места.", "Could not accept the invitation. Check your project limit and team capacity."));
    }
  }

  const time = new Intl.DateTimeFormat(db.language === "ru" ? "ru-RU" : "en-GB", { hour: "2-digit", minute: "2-digit" });

  return <section className="conversation" aria-label={t("Переписка", "Conversation")}>
    <header className="conversation-head">
      <Link className="icon-button chat-back" href="/messages/" scroll={false} aria-label={t("К списку чатов", "Back to conversations")}><ArrowLeft size={19} aria-hidden /></Link>
      {thread.kind === "direct" ? <div className="chat-contact">
        <Avatar profile={thread.person} />
        <div><ProfileName profile={thread.person} /><span className="hint">@{thread.person.telegram}</span></div>
      </div> : <div className="chat-contact">
        <span className="avatar" aria-hidden><Users size={20} /></span>
        <div><h2>{thread.project.name}</h2><span className="hint">{t("Чат команды", "Team chat")}</span></div>
      </div>}
      {thread.kind === "direct" && !thread.person.sample && <button className="button outline invite-button" type="button" onClick={() => { setError(""); setInviting(true); }}>
        <UserPlus size={16} aria-hidden />{t("Пригласить в мой проект", "Invite to my project")}
      </button>}
    </header>

    <div className="chat-scroll" ref={scroll} role="log" aria-label={t("История сообщений", "Message history")}>
      {oldest && <button className="button outline chat-older" type="button" disabled={paging} onClick={() => void older()}>{paging ? t("Загружаем…", "Loading…") : t("Загрузить предыдущие", "Load older messages")}</button>}
      {!loaded && <p className="hint">{t("Загружаем переписку…", "Loading conversation…")}</p>}
      {loaded && !history.length && !thread.welcome.length && <p className="hint">{t("Начни разговор первым.", "Start the conversation.")}</p>}
      {[...(oldest ? [] : thread.welcome), ...history].map(note => {
        const author = people.find(person => person.id === note.author);
        const mine = note.author === user.id;
        const invitation = note.invitation && db.applications.find(item => item.id === note.invitation);
        const project = invitation && db.projects.find(item => item.id === invitation.projectId);
        return <article className={`chat-bubble${mine ? " mine" : ""}`} key={note.id}>
          {!mine && author && <ProfileName profile={author} />}
          {invitation && project ? <div className="chat-invitation">
            <p><strong>{t("Приглашение в проект", "Project invitation")}</strong> · {project.name}</p>
            {invitation.state === "pending" && invitation.applicantId === user.id ? <div className="actions">
              <button type="button" className="button primary" onClick={() => answer(invitation.id, "accepted")}>{t("Вступить в проект", "Join the project")}</button>
              <button type="button" className="button outline" onClick={() => answer(invitation.id, "declined")}>{t("Отклонить", "Decline")}</button>
            </div> : <span className="hint">
              {invitation.state === "accepted" ? t("Принято", "Accepted") : invitation.state === "declined" ? t("Отклонено", "Declined") : invitation.state === "removed" ? t("Участие завершено", "Membership ended") : t("Ожидает ответа", "Waiting for a reply")}
            </span>}
            {invitation.state === "accepted" && isMember(db, project, user.id) && <Link className="text-link" href={teamHref(project.id)} scroll={false}>{t("Открыть чат команды", "Open team chat")}</Link>}
          </div> : <>{note.body && <p>{note.body}</p>}{note.invitation && <p className="hint">{t("Приглашение больше недоступно.", "This invitation is no longer available.")}</p>}{note.attachment && <AttachmentView file={note.attachment} />}</>}
          <time dateTime={new Date(note.at).toISOString()}>{time.format(note.at)}</time>
        </article>;
      })}
    </div>

    {thread.kind === "direct" && thread.person.sample && <p className="chat-hint hint">{t("Демо-диалог. Здесь можно проверить отправку сообщений.", "Demo conversation. You can test sending messages here.")}</p>}
    {!inviting && error && <p className="chat-hint error" role="alert">{error}</p>}
    {pending && <div className="pending-attachment">
      {preview ? <img src={preview} alt="" /> : <FileText size={22} aria-hidden />}
      <div><strong>{pending.name}</strong><small>{formatBytes(pending.blob.size, db.language)}</small></div>
      <button type="button" className="icon-button" disabled={working} onClick={() => { sendId.current = undefined; setPending(undefined); }}
        aria-label={t("Убрать вложение", "Remove attachment")}><X size={17} aria-hidden /></button>
    </div>}
    <form className="composer" onSubmit={send}>
      <input type="file" ref={input} className="sr-only" tabIndex={-1} aria-label={t("Файл для сообщения", "Message attachment")}
        onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void attach(file); }} />
      <button type="button" className="icon-button attach-button" disabled={working} onClick={() => input.current?.click()}
        title={t("Прикрепить файл до 3 МБ", "Attach a file up to 3 MB")} aria-label={t("Прикрепить файл", "Attach a file")}><Paperclip size={19} aria-hidden /></button>
      <textarea rows={2} maxLength={1600} aria-label={t("Текст сообщения", "Message text")} placeholder={t("Напиши сообщение…", "Write a message…")}
        value={draft} disabled={working} onChange={event => { sendId.current = undefined; setDraft(event.target.value); }} onKeyDown={event => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }} />
      <button className="button primary" type="submit" disabled={working || (!draft.trim() && !pending)} title={t("Отправить", "Send")} aria-label={t("Отправить", "Send")}><Send size={18} aria-hidden /></button>
    </form>
    {inviting && <Dialog title={t("Пригласить в мой проект", "Invite to my project")} close={() => { setError(""); setInviting(false); }}>
      {projectChoices.length ? <form className="form" onSubmit={invite}>
        <label>{t("Выбери проект", "Choose a project")}<select name="project" required>{projectChoices.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
        <label>{t("Должность", "Position")}<select name="position"><PositionOptions /></select></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary" type="submit">{t("Отправить приглашение", "Send invitation")}</button>
      </form> : <div className="form"><p>{t("Нужен свой проект со свободным местом и без активного приглашения для этого человека.", "You need a project you own with an open seat and no active invitation for this person.")}</p><Link className="text-link" href="/dashboard/">{t("В кабинет", "Go to dashboard")}</Link></div>}
    </Dialog>}
  </section>;
}
