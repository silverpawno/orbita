begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null check (char_length(full_name) between 1 and 42),
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{4,31}$'),
  role text not null default 'member' check (role in ('member','curator','admin')),
  specialization text not null default 'tech' check (specialization in ('tech','design','business')),
  intent text not null default 'team' check (intent in ('idea','team')),
  city text,
  bio text,
  skills text[] not null default '{}',
  avatar_url text,
  banner_url text,
  is_banned boolean not null default false,
  admin_initialized boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.seasons (
  id text primary key,
  title text not null,
  title_en text not null,
  theme text not null,
  theme_en text not null,
  description text,
  description_en text,
  status text not null check (status in ('open','active','closed')),
  stage text check (stage in ('finale','completed','archived')),
  is_current boolean not null default false,
  starts_on date not null,
  ends_on date not null,
  next_open date,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create unique index if not exists orbita_one_current_season on public.seasons (is_current) where is_current;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.seasons(id) on delete cascade,
  founder_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  tagline text not null,
  description text,
  demo_url text,
  looking_for_roles text[] not null default '{}' check (looking_for_roles <@ array['tech','design','business']),
  current_week smallint not null default 1 check (current_week between 1 and 4),
  votes_count integer not null default 0 check (votes_count >= 0),
  recruiting boolean,
  track text not null default 'season' check (track in ('open','season')),
  created_at timestamptz not null default now()
);
create index if not exists orbita_projects_season on public.projects (season_id, created_at);
create index if not exists orbita_projects_founder on public.projects (founder_id);

create table if not exists public.team_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('application','invite')),
  role_requested text not null check (role_requested in ('developer','designer','marketing','analyst')),
  message text not null default '',
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  is_revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists orbita_live_requests on public.team_requests (project_id,user_id)
  where status in ('pending','accepted') and not is_revoked;
create index if not exists orbita_requests_user on public.team_requests (user_id, created_at);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_in_team text not null check (role_in_team in ('developer','designer','marketing','analyst')),
  is_founder boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create unique index if not exists orbita_single_founder on public.project_members (project_id) where is_founder;
create index if not exists orbita_member_projects on public.project_members (user_id, project_id);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  week_number smallint not null check (week_number between 1 and 4),
  summary text not null,
  proof_url text not null,
  created_at timestamptz not null default now(),
  unique (project_id, week_number)
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  title text not null,
  title_en text not null,
  content text not null,
  content_en text not null,
  image_url text,
  is_popup_announcement boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  type text not null check (type in ('vote','invite','application','membership','season')),
  title text not null,
  title_en text,
  body text not null default '',
  related_id text,
  from_id uuid references public.profiles(id) on delete set null,
  about_id uuid references public.profiles(id) on delete set null,
  position text,
  event text,
  stage text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orbita_notifications_inbox on public.notifications (user_id, created_at desc);

create table if not exists public.notification_reads (
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_id text not null references public.notifications(id) on delete cascade,
  primary key (user_id, notification_id)
);

create table if not exists public.news_dismissals (
  user_id uuid not null references public.profiles(id) on delete cascade,
  news_id uuid not null references public.news(id) on delete cascade,
  primary key (user_id, news_id)
);

create table if not exists public.profile_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  language text not null default 'ru' check (language in ('ru','en')),
  theme text not null default 'light' check (theme in ('light','dark','winter','halloween'))
);

create table if not exists public.project_votes (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (project_id, user_id)
);
create table if not exists public.orbita_sample_votes (
  sample_id text not null check (sample_id in ('loopnote','kinetic','second-serve','pocket-lab','quiet-hours','shelf-club','lineup','fieldwork','transit-zine')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (sample_id, user_id)
);

create table if not exists public.project_check_items (
  project_id uuid not null references public.projects(id) on delete cascade,
  week_number smallint not null check (week_number between 1 and 4),
  item_index smallint not null check (item_index between 0 and 8),
  primary key (project_id, week_number, item_index)
);
create table if not exists public.project_feedback (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id text primary key,
  project_id uuid unique references public.projects(id) on delete cascade,
  last_message bigint,
  updated_at timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id text not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);
create index if not exists orbita_direct_inbox on public.conversation_members (user_id, conversation_id);

create table if not exists public.messages (
  cursor bigint generated always as identity primary key,
  id uuid not null unique,
  conversation_id text not null references public.conversations(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 1600),
  invitation_id uuid references public.team_requests(id) on delete set null,
  attachment_url text,
  attachment_path text,
  attachment_name text,
  attachment_type text check (attachment_type in ('photo','file')),
  attachment_bytes integer check (attachment_bytes between 1 and 3145728),
  created_at timestamptz not null default now()
);
create index if not exists orbita_chat_history on public.messages (conversation_id, cursor desc);
create index if not exists orbita_message_rate on public.messages (author_id, created_at desc);

create table if not exists public.conversation_reads (
  conversation_id text not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  cursor bigint not null,
  primary key (conversation_id, user_id)
);

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_name text not null,
  project_title text not null,
  highlights boolean not null,
  unique (owner_id, project_id, highlights)
);
create table if not exists public.portfolio_reports (
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  week_number smallint not null check (week_number between 1 and 4),
  reported_at timestamptz not null,
  headline text,
  primary key (portfolio_id, week_number)
);

create table if not exists public.orbita_revision (
  id boolean primary key default true check (id),
  revision bigint not null default 0
);
insert into public.orbita_revision (id) values (true) on conflict do nothing;

insert into public.seasons (id,title,title_en,theme,theme_en,status,stage,is_current,starts_on,ends_on,next_open)
select id,title,title_en,theme,theme_en,status,stage,is_current,starts_on,ends_on,next_open
from (values
  ('cohort-02','Поток 02','Cohort 02','Сервисы для студентов и образования','Tools for students and education','open',null,true,date '2026-12-01',date '2026-12-29',date '2026-12-30'),
  ('cohort-01','Поток 01','Cohort 01','Повседневная жизнь кампуса','Campus life','closed','completed',false,date '2026-10-26',date '2026-11-22',null),
  ('cohort-00','Поток 00','Cohort 00','Открытая тема','Open topic','closed','archived',false,date '2026-09-21',date '2026-10-18',null)
) as seed(id,title,title_en,theme,theme_en,status,stage,is_current,starts_on,ends_on,next_open)
where not exists (select 1 from public.seasons)
  and (select revision from public.orbita_revision where id) = 0
on conflict do nothing;

do $$
declare name text;
begin
  foreach name in array array['profiles','seasons','projects','project_members','weekly_reports','team_requests','notifications','news',
    'notification_reads','news_dismissals','profile_preferences','project_votes','orbita_sample_votes','project_check_items','project_feedback',
    'conversations','conversation_members','messages','conversation_reads','portfolios','portfolio_reports','orbita_revision']
  loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on table public.%I from public, anon, authenticated', name);
    execute format('grant select, insert, update, delete on table public.%I to service_role', name);
  end loop;
end $$;
revoke all on sequence public.messages_cursor_seq from public, anon, authenticated;
grant usage, select on sequence public.messages_cursor_seq to service_role;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,3145728,array['image/jpeg','image/webp']),
 ('news-images','news-images',true,3145728,array['image/jpeg','image/webp']),
 ('chat-files','chat-files',true,3145728,array['image/jpeg','image/webp','application/octet-stream'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.orbita_create_profile()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  handle text := lower(trim(coalesce(metadata->>'telegram','')));
  fallback text := 'member_' || replace(new.id::text, '-', '');
  display_name text := left(trim(coalesce(metadata->>'name','')),42);
begin
  -- Take the same lock as writes through the application before touching a profile.
  update public.orbita_revision set revision = revision + 1 where id;
  if tg_op = 'UPDATE' then
    update public.profiles set email = new.email where id = new.id;
    if found then return new; end if;
  end if;
  fallback := left(fallback, 32);
  handle := regexp_replace(handle, '^@', '');
  if handle !~ '^[a-z][a-z0-9_]{4,31}$' or left(handle,12) = 'orbita_demo_' or
     exists (select 1 from public.profiles where username = handle) then handle := fallback; end if;
  while exists (select 1 from public.profiles where username = handle) loop
    handle := left('member_' || replace(gen_random_uuid()::text,'-',''),32);
  end loop;
  insert into public.profiles (id,email,full_name,username,specialization,intent)
  values (new.id,new.email,coalesce(nullif(display_name,''),handle),handle,
    case when metadata->>'role' in ('tech','design','business') then metadata->>'role' else 'tech' end,
    case when metadata->>'intent' = 'idea' then 'idea' else 'team' end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists orbita_auth_profile on auth.users;
create trigger orbita_auth_profile after insert or update of email on auth.users
for each row execute function public.orbita_create_profile();

-- Backfill profiles if Auth users already exist in this Supabase project.
insert into public.profiles (id,email,full_name,username)
select id,email,'Участник ORBITA','member_' || left(replace(id::text,'-',''),24) from auth.users
where not exists (select 1 from public.profiles where profiles.id = users.id)
on conflict (id) do nothing;

create or replace function public.orbita_bootstrap_admin(p_user uuid,p_email text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id=p_user and not admin_initialized and not is_banned) then return; end if;
  perform 1 from public.orbita_revision where id for update;
  update public.profiles p set role='admin', admin_initialized=true
  where p.id=p_user and not p.admin_initialized and not p.is_banned and lower(p.email)=lower(p_email)
    and exists (select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null and lower(u.email)=lower(p_email));
  if found then update public.orbita_revision set revision=revision+1 where id; end if;
end $$;

create or replace function public.orbita_finish_expired_season()
returns boolean language plpgsql set search_path = ''
as $$
declare finished public.seasons;
begin
  perform 1 from public.orbita_revision where id for update;
  update public.seasons set status='closed',stage='completed'
  where is_current and ends_at<=now() and stage is distinct from 'completed'
  returning * into finished;
  if not found then return false; end if;
  insert into public.notifications (id,type,title,title_en,body,event,stage,created_at)
  values ('season-finished:' || finished.id || ':' || floor(extract(epoch from finished.ends_at)*1000)::bigint,
    'season',finished.title,finished.title_en,'status','status','completed',finished.ends_at)
  on conflict do nothing;
  update public.orbita_revision set revision=revision+1 where id;
  return true;
end $$;

-- JSON is the response envelope for PostgREST. Every persistent field is in a typed column.
create or replace function public.orbita_workspace()
returns jsonb language sql stable set search_path = ''
as $$
select jsonb_build_object(
  'revision',(select revision::text from public.orbita_revision where id),
  'profiles',array(select p from public.profiles p order by created_at,id),
  'seasons',array(select s from public.seasons s order by is_current desc,created_at desc,starts_on desc),
  'projects',array(select p from public.projects p order by created_at,id),
  'weekly_reports',array(select r from public.weekly_reports r order by week_number),
  'team_requests',array(select r from public.team_requests r order by created_at,id),
  'project_votes',array(select v from public.project_votes v),
  'orbita_sample_votes',array(select v from public.orbita_sample_votes v),
  'project_check_items',array(select c from public.project_check_items c),
  'project_feedback',array(select f from public.project_feedback f order by created_at,id),
  'notifications',array(select n from public.notifications n order by created_at desc,id),
  'notification_reads',array(select r from public.notification_reads r),
  'news',array(select n from public.news n order by created_at desc,id),
  'news_dismissals',array(select d from public.news_dismissals d),
  'profile_preferences',array(select p from public.profile_preferences p)
)
$$;

create or replace function public.orbita_can_chat(p_actor uuid,p_room text,p_send boolean default false)
returns boolean language plpgsql stable set search_path = ''
as $$
declare parts text[] := string_to_array(p_room,'/');
declare peer text;
begin
  if not exists (select 1 from public.profiles where id=p_actor and not is_banned) then return false; end if;
  if parts[1]='team' and cardinality(parts)=2 and parts[2] ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    return exists (select 1 from public.project_members where user_id=p_actor and project_id=parts[2]::uuid);
  end if;
  if parts[1]<>'dm' or cardinality(parts)<>3 or parts[2] collate "C" >= parts[3] collate "C" or
     (parts[2]<>p_actor::text and parts[3]<>p_actor::text) then return false; end if;
  peer := case when parts[2]=p_actor::text then parts[3] else parts[2] end;
  if peer ~ '^demo:[0-5]$' then return true; end if;
  if peer is null or peer !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  return exists (select 1 from public.profiles where id=peer::uuid and (not p_send or not is_banned));
end $$;

create or replace function public.orbita_note(p_message public.messages)
returns jsonb language sql stable set search_path = ''
as $$
select jsonb_strip_nulls(jsonb_build_object(
  'id',p_message.id,'cursor',p_message.cursor::text,'author',p_message.author_id,
  'body',p_message.body,'at',floor(extract(epoch from p_message.created_at)*1000),
  'invitation',p_message.invitation_id,
  'attachment',case when p_message.attachment_url is not null then jsonb_build_object(
    'id',p_message.id,'name',p_message.attachment_name,'kind',p_message.attachment_type,'bytes',p_message.attachment_bytes) end
))
$$;

create or replace function public.orbita_chat_send(p_actor uuid,p_room text,p_id uuid,p_body text,
  p_invitation uuid default null,p_path text default null,p_url text default null,p_name text default null,p_kind text default null,p_bytes integer default null)
returns jsonb language plpgsql set search_path = ''
as $$
declare entry public.messages;
declare part text;
begin
  perform 1 from public.orbita_revision where id for share;
  if not public.orbita_can_chat(p_actor,p_room,true) then raise exception 'forbidden' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,904));
  select * into entry from public.messages where id=p_id;
  if found then
    if entry.conversation_id<>p_room or entry.author_id<>p_actor then raise exception 'conflict' using errcode='23505'; end if;
    return jsonb_build_object('item',public.orbita_note(entry),'inserted',false);
  end if;
  if (select count(*) from (select 1 from public.messages where author_id=p_actor and created_at > now()-interval '1 minute' limit 45) recent)>=45
     and p_invitation is null then raise exception 'slow-down' using errcode='P0001'; end if;
  if coalesce(p_body,'')='' and p_invitation is null and p_path is null then raise exception 'invalid' using errcode='22023'; end if;
  insert into public.conversations (id,project_id)
  values (p_room,case when starts_with(p_room,'team/') then split_part(p_room,'/',2)::uuid end)
  on conflict (id) do nothing;
  perform 1 from public.conversations where id=p_room for update;
  if starts_with(p_room,'dm/') then
    foreach part in array (string_to_array(p_room,'/'))[2:3] loop
      if not starts_with(part,'demo:') then
        insert into public.conversation_members (conversation_id,user_id)
        values (p_room,part::uuid) on conflict do nothing;
      end if;
    end loop;
  end if;
  insert into public.messages (id,conversation_id,author_id,body,invitation_id,attachment_path,attachment_url,attachment_name,attachment_type,attachment_bytes)
  values (p_id,p_room,p_actor,p_body,p_invitation,p_path,p_url,p_name,p_kind,p_bytes)
  on conflict (id) do nothing returning * into entry;
  if not found then
    select * into entry from public.messages where id=p_id and conversation_id=p_room and author_id=p_actor;
    if not found then raise exception 'conflict' using errcode='23505'; end if;
    return jsonb_build_object('item',public.orbita_note(entry),'inserted',false);
  end if;
  update public.conversations set last_message=entry.cursor,updated_at=now() where id=p_room;
  return jsonb_build_object('item',public.orbita_note(entry),'inserted',true);
end $$;

create or replace function public.orbita_chat_history(p_actor uuid,p_room text,p_before bigint default null,p_after bigint default null)
returns jsonb language plpgsql stable set search_path = ''
as $$
declare result jsonb;
begin
  if not public.orbita_can_chat(p_actor,p_room) then raise exception 'forbidden' using errcode='42501'; end if;
  if p_after is not null then
    select jsonb_build_object('items',coalesce(jsonb_agg(public.orbita_note(m) order by m.cursor),'[]'::jsonb),'before',null)
    into result from (select * from public.messages where conversation_id=p_room and cursor>p_after order by cursor limit 35) m;
  else
    with page as (select * from public.messages where conversation_id=p_room and (p_before is null or cursor<p_before) order by cursor desc limit 36)
    select jsonb_build_object('items',coalesce(jsonb_agg(public.orbita_note(m) order by m.cursor),'[]'::jsonb),
      'before',case when (select count(*) from page)>35 then min(m.cursor)::text end)
    into result from (select * from page order by cursor desc limit 35) m;
  end if;
  return result;
end $$;

create or replace function public.orbita_chat_inbox(p_actor uuid)
returns jsonb language plpgsql stable set search_path = ''
as $$
declare result jsonb;
begin
  if not exists (select 1 from public.profiles where id=p_actor and not is_banned) then raise exception 'account-blocked' using errcode='42501'; end if;
  with rooms as (
    select conversation_id as id from public.conversation_members where user_id=p_actor
    union
    select c.id from public.project_members pm join public.conversations c on c.project_id=pm.project_id where pm.user_id=p_actor
  )
  select coalesce(jsonb_agg(jsonb_build_object('key',c.id,'last',public.orbita_note(m),'unread', unread.total)
    order by c.updated_at desc),'[]'::jsonb)
  into result from rooms join public.conversations c using(id)
  join public.messages m on m.cursor=c.last_message
  left join public.conversation_reads r on r.conversation_id=c.id and r.user_id=p_actor
  cross join lateral (
    select count(*) as total from
      (select 1 from public.messages where conversation_id=c.id and cursor>coalesce(r.cursor,0) and author_id<>p_actor limit 100) recent
  ) unread;
  return result;
end $$;

create or replace function public.orbita_chat_read(p_actor uuid,p_room text,p_cursor bigint)
returns void language plpgsql set search_path = ''
as $$
begin
  perform 1 from public.orbita_revision where id for share;
  if not public.orbita_can_chat(p_actor,p_room) then raise exception 'forbidden' using errcode='42501'; end if;
  if not exists (select 1 from public.messages where conversation_id=p_room and cursor=p_cursor) then
    raise exception 'invalid' using errcode='22023';
  end if;
  insert into public.conversation_reads as r (conversation_id,user_id,cursor) values (p_room,p_actor,p_cursor)
  on conflict (conversation_id,user_id) do update set cursor=greatest(r.cursor,excluded.cursor);
end $$;

create or replace function public.orbita_chat_attachment(p_actor uuid,p_id uuid)
returns jsonb language plpgsql stable set search_path = ''
as $$
declare entry public.messages;
begin
  select * into entry from public.messages where id=p_id and attachment_url is not null;
  if not found then return null; end if;
  if not public.orbita_can_chat(p_actor,entry.conversation_id) then raise exception 'forbidden' using errcode='42501'; end if;
  return jsonb_build_object('path',entry.attachment_path,'name',entry.attachment_name,'kind',entry.attachment_type);
end $$;

-- Apply only changed rows in one transaction, with compare-and-swap for competing requests.
create or replace function public.orbita_commit(p_revision bigint,p_changes jsonb,p_invite jsonb default null)
returns jsonb language plpgsql set search_path = ''
as $$
declare change jsonb;
declare data jsonb;
declare relation text;
declare keys text;
declare columns text;
declare assignments text;
declare key_filter text;
declare version bigint;
declare removed_files text[] := array[]::text[];
begin
  select revision into version from public.orbita_revision where id for update;
  if version<>p_revision then return jsonb_build_object('committed',false); end if;
  for change in select value from jsonb_array_elements(p_changes) loop
    relation := change->>'table';
    data := change->'row';
    keys := case relation
      when 'profiles' then 'id' when 'seasons' then 'id' when 'projects' then 'id'
      when 'team_requests' then 'id' when 'project_members' then 'id'
      when 'weekly_reports' then 'project_id,week_number' when 'notifications' then 'id'
      when 'news' then 'id' when 'notification_reads' then 'user_id,notification_id'
      when 'news_dismissals' then 'user_id,news_id' when 'project_votes' then 'project_id,user_id'
      when 'orbita_sample_votes' then 'sample_id,user_id' when 'profile_preferences' then 'user_id'
      when 'project_check_items' then 'project_id,week_number,item_index' when 'project_feedback' then 'id'
    end;
    if keys is null then raise exception 'invalid table'; end if;
    if change->>'action'='delete' then
      if relation='seasons' then
        removed_files := removed_files || array(select m.attachment_path from public.messages m
          join public.conversations c on c.id=m.conversation_id join public.projects p on p.id=c.project_id
          where p.season_id=data->>'id' and m.attachment_path is not null);
      end if;
      select string_agg(format('target.%I = source.%I',key,key),' and ') into key_filter
      from unnest(string_to_array(keys,',')) key;
      execute format('delete from public.%1$I target using jsonb_populate_record(null::public.%1$I,$1) source where %2$s',relation,key_filter) using data;
    elsif change->>'action'='upsert' then
      select string_agg(format('%I',field),','), string_agg(format('%1$I=excluded.%1$I',field),',')
        filter (where field<>all(string_to_array(keys,','))) into columns,assignments from jsonb_object_keys(data) field;
      execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I,$1)
        on conflict (%3$s) do %4$s',relation,columns,keys,case when assignments is null then 'nothing' else 'update set '||assignments end) using data;
    else raise exception 'invalid action'; end if;
  end loop;
  if p_invite is not null then
    perform public.orbita_chat_send((p_invite->>'actor')::uuid,p_invite->>'room',(p_invite->>'id')::uuid,'',(p_invite->>'request')::uuid);
  end if;
  if jsonb_array_length(p_changes)>0 or p_invite is not null then
    update public.orbita_revision set revision=revision+1 where id;
  end if;
  return jsonb_build_object('committed',true,'removed_files',removed_files);
end $$;

create or replace function public.orbita_publish_portfolio(p_actor uuid,p_project uuid,p_highlights boolean)
returns uuid language plpgsql set search_path = ''
as $$
declare result uuid;
begin
  perform 1 from public.orbita_revision where id for share;
  if not exists (select 1 from public.profiles u join public.project_members m on m.user_id=u.id
    where u.id=p_actor and not u.is_banned and m.project_id=p_project)
    or not exists (select 1 from public.weekly_reports where project_id=p_project) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  insert into public.portfolios (owner_id,project_id,owner_name,project_title,highlights)
  select u.id,p.id,u.full_name,p.title,p_highlights from public.profiles u cross join public.projects p
    where u.id=p_actor and p.id=p_project
  on conflict (owner_id,project_id,highlights) do update set owner_name=excluded.owner_name,project_title=excluded.project_title
  returning id into result;
  insert into public.portfolio_reports (portfolio_id,week_number,reported_at,headline)
  select result,week_number,created_at,case when p_highlights then left(summary,100) end
  from public.weekly_reports where project_id=p_project
  on conflict (portfolio_id,week_number) do update set reported_at=excluded.reported_at,headline=excluded.headline;
  return result;
end $$;

create or replace function public.orbita_public_portfolio(p_id uuid)
returns jsonb language sql stable set search_path = ''
as $$
select jsonb_strip_nulls(jsonb_build_object(
  'name',p.owner_name,'project',p.project_title,
  'dates',array(select floor(extract(epoch from r.reported_at)*1000) from public.portfolio_reports r where r.portfolio_id=p.id order by week_number),
  'highlights',case when p.highlights then array(select r.headline from public.portfolio_reports r where r.portfolio_id=p.id order by week_number) end
)) from public.portfolios p where p.id=p_id
$$;

do $$
declare routine regprocedure;
begin
  for routine in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and left(p.proname,7)='orbita_' loop
    execute format('revoke all on function %s from public, anon, authenticated',routine);
    execute format('grant execute on function %s to service_role',routine);
  end loop;
end $$;
notify pgrst, 'reload schema';
commit;
