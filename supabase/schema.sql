-- Stacked Bag: accounts, saved progress and leaderboards.

-- The public side of an account. Emails and passwords stay in Supabase's own auth tables.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (name ~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,14}[A-Za-z0-9]$'),
  face       text not null default 'bob' check (face ~ '^[a-z]{2,12}$'),
  created_at timestamptz not null default now()
);
create unique index profiles_name on public.profiles (lower(name));

-- Everything a player would lose by switching phones. Only they can see it.
create table public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null check (octet_length(data::text) < 400000),
  updated_at timestamptz not null default now()
);

-- One daily per player per day. Only the score function can add rows.
create table public.scores (
  day        date not null,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  points     bigint not null,
  to_par     integer not null,
  grid       text not null,
  version    integer not null,  -- which rules the round was played on
  created_at timestamptz not null default now(),
  primary key (day, user_id)
);
create index scores_board on public.scores (day, points desc, created_at);
create index scores_player on public.scores (user_id);

-- Finished Tours. Only the score function can add rows.
create table public.tours (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  seed       text not null check (char_length(seed) <= 60),
  points     bigint not null,
  version    integer not null,
  holes      integer not null,
  courses    integer not null,
  crew       text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (user_id, seed)
);
create index tours_board on public.tours (points desc);

alter table public.profiles enable row level security;
alter table public.saves    enable row level security;
alter table public.scores   enable row level security;
alter table public.tours    enable row level security;

-- Start from nothing, then hand out only what each kind of visitor needs.
revoke all on public.profiles, public.saves, public.scores, public.tours from anon, authenticated;
grant select on public.profiles, public.scores, public.tours to anon, authenticated;
grant insert (id, name, face), update (name, face) on public.profiles to authenticated;
grant select, insert (user_id, data, updated_at), update (data, updated_at, user_id) on public.saves to authenticated;
grant all on public.profiles, public.saves, public.scores, public.tours to service_role;

create policy "anyone can see player names" on public.profiles for select to anon, authenticated using (true);
create policy "players create their own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "players edit their own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "players read their own save" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "players create their own save" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "players update their own save" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "anyone can see daily scores" on public.scores for select to anon, authenticated using (true);
create policy "anyone can see Tour scores" on public.tours for select to anon, authenticated using (true);

-- Leaderboards: the top 50, plus your own row wherever it is.
-- All time and the Tour only count rounds on the newest rules, so a big balance change starts them fresh.
create function public.daily_board(p_day date)
returns table (place bigint, name text, face text, points bigint, to_par integer, me boolean)
language sql stable security invoker set search_path = '' as $$
  with r as (select rank() over (order by s.points desc) as place, p.name, p.face, s.points, s.to_par, s.user_id = (select auth.uid()) as me, s.created_at
             from public.scores s join public.profiles p on p.id = s.user_id where s.day = p_day)
  select r.place, r.name, r.face, r.points, r.to_par, coalesce(r.me, false) from r where r.place <= 50 or r.me order by r.place, r.created_at limit 60
$$;
create function public.all_time_board()
returns table (place bigint, name text, face text, points bigint, played bigint, me boolean)
language sql stable security invoker set search_path = '' as $$
  with t as (select s.user_id, least(sum(s.points), 9000000000000000)::bigint as points, count(*) as played from public.scores s where s.version = (select max(version) from public.scores) group by s.user_id),
       r as (select rank() over (order by t.points desc) as place, p.name, p.face, t.points, t.played, t.user_id = (select auth.uid()) as me from t join public.profiles p on p.id = t.user_id)
  select r.place, r.name, r.face, r.points, r.played, coalesce(r.me, false) from r where r.place <= 50 or r.me order by r.place, r.name limit 60
$$;
create function public.tour_board()
returns table (place bigint, name text, face text, points bigint, holes integer, courses integer, me boolean)
language sql stable security invoker set search_path = '' as $$
  with t as (select distinct on (x.user_id) x.user_id, x.points, x.holes, x.courses from public.tours x where x.version = (select max(version) from public.tours) order by x.user_id, x.points desc),
       r as (select rank() over (order by t.points desc) as place, p.name, p.face, t.points, t.holes, t.courses, t.user_id = (select auth.uid()) as me from t join public.profiles p on p.id = t.user_id)
  select r.place, r.name, r.face, r.points, r.holes, r.courses, coalesce(r.me, false) from r where r.place <= 50 or r.me order by r.place, r.name limit 60
$$;
revoke execute on function public.daily_board(date), public.all_time_board(), public.tour_board() from public;
grant execute on function public.daily_board(date), public.all_time_board(), public.tour_board() to anon, authenticated;

-- Who owns the Club Pass. Only the pass function can add or remove rows. Players can see their own.
create table public.passes (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  payment    text unique,
  created_at timestamptz not null default now()
);
alter table public.passes enable row level security;
revoke all on public.passes from anon, authenticated;
grant select on public.passes to authenticated;
grant all on public.passes to service_role;
create policy "players see their own pass" on public.passes for select to authenticated using ((select auth.uid()) = user_id);

-- How far new visitors get. Only daily totals: no ids, no names, no addresses, nothing about anyone.
create table public.steps (
  day  date   not null,                       -- the day they first showed up
  door text   not null check (door in ('site','link','friends','dles','reddit','tiktok','ig','yt','discord','hn','itch','x','fb')),   -- link = challenge or party link; the rest are ?from= tags (js/count.js)
  step text   not null check (step in ('land','start','h1','h2','h3','back')),
  n    bigint not null default 0,
  primary key (day, door, step)
);
alter table public.steps enable row level security;
revoke all on public.steps from anon, authenticated;
grant all on public.steps to service_role;
-- Who runs the game. Only they can see the totals.
create table public.owners (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.owners enable row level security;
revoke all on public.owners from anon, authenticated;
grant all on public.owners to service_role;
insert into public.owners (user_id) select user_id from public.passes where payment = 'owner';   -- give yourself an owner pass first

-- Anyone can add 1 to a total for the last few days. That is all this can do.
create function public.count_step(p_step text, p_day date, p_door text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_step is null or p_step not in ('land','start','h1','h2','h3','back') or p_door is null
     or p_door not in ('site','link','friends','dles','reddit','tiktok','ig','yt','discord','hn','itch','x','fb')   -- keep in step with DOORS in js/count.js
     or p_day is null or p_day < current_date - 3 or p_day > current_date + 1 then return; end if;
  insert into public.steps as s (day, door, step, n) values (p_day, p_door, p_step, 1) on conflict (day, door, step) do update set n = s.n + 1;
end $$;
-- The totals, or null for anybody who doesn't run the game.
create function public.step_counts(p_days integer default 30) returns json
language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from public.owners o where o.user_id = (select auth.uid()))
    then (select coalesce(json_agg(json_build_object('day', s.day, 'door', s.door, 'step', s.step, 'n', s.n) order by s.day), '[]'::json) from public.steps s where s.day > current_date - least(greatest(coalesce(p_days, 30), 1), 400)) end
$$;
revoke execute on function public.count_step(text, date, text), public.step_counts(integer) from public, anon, authenticated;
grant execute on function public.count_step(text, date, text) to anon, authenticated;
grant execute on function public.step_counts(integer) to authenticated;

-- Closest to the pin: one swing a day. Anonymous, one shot per browser per day.
create table public.pin_shots (
  day  date not null,
  sid  text not null check (length(sid) between 8 and 40),
  name text check (name is null or length(name) <= 16),
  ft   real not null check (ft >= 0 and ft <= 3000),
  dy   real not null check (abs(dy) <= 400),
  ds   real not null check (abs(ds) <= 400),
  at   timestamptz not null default now(),
  primary key (day, sid)
);
create index pin_shots_day_ft on public.pin_shots (day, ft);
alter table public.pin_shots enable row level security;
revoke all on public.pin_shots from anon, authenticated;
grant all on public.pin_shots to service_role;
create function public.pin_score(f real) returns real language sql immutable set search_path = '' as $$
  select case when f <= 0.18 then 100 else round((100 * exp(-f / 30.0))::numeric, 2)::real end
$$;
create function public.pin_stats(p_day date, p_sid text) returns json
language sql stable security definer set search_path = '' as $$
  with me as (select ft from public.pin_shots where day = p_day and sid = p_sid),
  hist as (select least(19, floor(public.pin_score(ft) / 5))::int b, count(*) n from public.pin_shots where day = p_day group by 1)
  select json_build_object(
    'n', (select count(*) from public.pin_shots where day = p_day),
    'beat', (select count(*) from public.pin_shots s, me where s.day = p_day and s.ft > me.ft),
    'hist', (select json_agg(coalesce(h.n, 0) order by g) from generate_series(0, 19) g left join hist h on h.b = g),
    'balls', (select coalesce(json_agg(json_build_object('dy', dy, 'ds', ds, 'name', name, 'ft', ft)), '[]'::json) from
               (select dy, ds, name, ft from public.pin_shots where day = p_day and sid <> coalesce(p_sid, '') order by ft limit 11) b)
  )
$$;
create function public.pin_shot(p_day date, p_sid text, p_ft real, p_dy real, p_ds real, p_name text default null) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if p_day is null or p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then
    raise exception 'wrong day';
  end if;
  insert into public.pin_shots (day, sid, name, ft, dy, ds)
  values (p_day, p_sid, nullif(left(regexp_replace(coalesce(p_name, ''), '[^A-Za-z0-9 ''_-]', '', 'g'), 16), ''), p_ft, p_dy, p_ds)
  on conflict (day, sid) do nothing;   -- your first swing is the one that counts
  return public.pin_stats(p_day, p_sid);
end $$;
revoke execute on function public.pin_stats(date, text), public.pin_shot(date, text, real, real, real, text) from public;
grant execute on function public.pin_stats(date, text), public.pin_shot(date, text, real, real, real, text) to anon, authenticated;

-- Heat (2026-12-18). A run's Heat is in its seed (tour3-...-h3), read the same way rules.js reads it, so the database fills it in
alter table public.tours add column if not exists heat integer not null default 0 check (heat between 0 and 8);
create or replace function public.tour_heat_from_seed() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.heat := case when new.seed like 'tour3-%' then least(8, coalesce(substring(new.seed from '-h(\d)$')::int, 0)) else 0 end;
  return new;
end $$;
revoke execute on function public.tour_heat_from_seed() from public, anon, authenticated;
create trigger tours_heat before insert or update of seed on public.tours for each row execute function public.tour_heat_from_seed();
-- tour_board with each player's Heat. The app falls back to tour_board if this is missing
create or replace function public.tour_board_heat()
returns table (place bigint, name text, face text, points bigint, holes integer, courses integer, me boolean, heat integer)
language sql stable security invoker set search_path = '' as $$
  with t as (select distinct on (x.user_id) x.user_id, x.points, x.holes, x.courses, x.heat from public.tours x where x.version = (select max(version) from public.tours) order by x.user_id, x.points desc),
       r as (select rank() over (order by t.points desc) as place, p.name, p.face, t.points, t.holes, t.courses, t.heat, t.user_id = (select auth.uid()) as me from t join public.profiles p on p.id = t.user_id)
  select r.place, r.name, r.face, r.points, r.holes, r.courses, coalesce(r.me, false), r.heat from r where r.place <= 50 or r.me order by r.place, r.name limit 60
$$;
revoke execute on function public.tour_board_heat() from public;
grant execute on function public.tour_board_heat() to anon, authenticated;

-- This week: every daily from Monday to Sunday (UTC), added up. Rewards showing up every day
create or replace function public.weekly_board(p_day date)
returns table (place bigint, name text, face text, points bigint, played bigint, me boolean)
language sql stable security invoker set search_path = '' as $$
  with w as (select date_trunc('week', p_day::timestamp)::date as a),
       t as (select s.user_id, least(sum(s.points), 9000000000000000)::bigint as points, count(*) as played from public.scores s, w where s.day >= w.a and s.day < w.a + 7 group by s.user_id),
       r as (select rank() over (order by t.points desc) as place, p.name, p.face, t.points, t.played, t.user_id = (select auth.uid()) as me from t join public.profiles p on p.id = t.user_id)
  select r.place, r.name, r.face, r.points, r.played, coalesce(r.me, false) from r where r.place <= 50 or r.me order by r.place, r.name limit 60
$$;
revoke execute on function public.weekly_board(date) from public;
grant execute on function public.weekly_board(date) to anon, authenticated;

-- Bring 3 friends: each new browser that arrives on someone's link and plays counts once.
create table if not exists public.referrals (friend text primary key check (char_length(friend) between 8 and 64), ref text not null check (ref ~ '^[a-z0-9]{8}$'), at timestamptz not null default now());
create index if not exists referrals_ref on public.referrals (ref);
alter table public.referrals enable row level security;
create or replace function public.credit_friend(p_ref text, p_friend text) returns void language sql security definer set search_path = '' as $$
  insert into public.referrals (friend, ref) select p_friend, p_ref where p_ref ~ '^[a-z0-9]{8}$' and char_length(p_friend) between 8 and 64 on conflict (friend) do nothing
$$;
create or replace function public.friend_count(p_ref text) returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.referrals where ref = p_ref
$$;
revoke execute on function public.credit_friend(text, text), public.friend_count(text) from public;
grant execute on function public.credit_friend(text, text), public.friend_count(text) to anon, authenticated;

-- Group chat leagues (2026-12-30). A private board for the pin: every pin score from Monday to Sunday (UTC) adds up, most points wins the week.
-- No account needed. A player is the same random browser id the pin uses. It works like a password here, so no function ever returns one.
create table if not exists public.leagues (
  code  text primary key check (code ~ '^[A-HJKMNP-Z2-9]{6}$'),
  name  text not null check (char_length(name) between 2 and 24),
  owner text not null check (char_length(owner) between 8 and 40),
  at    timestamptz not null default now()
);
create table if not exists public.league_players (
  code text not null references public.leagues (code) on delete cascade,
  sid  text not null check (char_length(sid) between 8 and 40),
  name text not null check (char_length(name) between 2 and 16),
  at   timestamptz not null default now(),
  primary key (code, sid)
);
create unique index if not exists league_players_name on public.league_players (code, lower(name));
create index if not exists league_players_sid on public.league_players (sid);
create index if not exists pin_shots_sid on public.pin_shots (sid, day);
alter table public.leagues enable row level security;
alter table public.league_players enable row level security;
revoke all on public.leagues, public.league_players from anon, authenticated;
grant all on public.leagues, public.league_players to service_role;

create or replace function public.league_tidy(t text, n integer) returns text language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9 ''_.!&-]', '', 'g'), '\s+', ' ', 'g')), n))
$$;
-- One league as one player sees it. Anyone with the code can see its name and size; the board is for players only
create or replace function public.league_view(p_code text, p_sid text, p_day date) returns json
language sql stable security definer set search_path = '' as $$
  with l as (select * from public.leagues where code = upper(p_code)),
  d as (select greatest(least(coalesce(p_day, (now() at time zone 'utc')::date), (now() at time zone 'utc')::date + 1), (now() at time zone 'utc')::date - 1) as day),
  w as (select day, date_trunc('week', day::timestamp)::date as a from d),
  pl as (select p.sid, p.name, p.at from public.league_players p join l on l.code = p.code),
  wk as (select s.sid, date_trunc('week', s.day::timestamp)::date as a, sum(public.pin_score(s.ft)::numeric) as pts, count(*) as days, max(s.ft) filter (where s.day = w.day) as today
         from public.pin_shots s join pl on pl.sid = s.sid cross join l cross join w
         where s.day >= date_trunc('week', l.at at time zone 'utc')::date and s.day < w.a + 7 group by 1, 2),
  won as (select distinct on (wk.a) wk.a, wk.sid, wk.pts from wk, w where wk.a < w.a order by wk.a, wk.pts desc, wk.days desc, wk.sid),
  mine as (select exists (select 1 from pl where sid = p_sid) as yes),
  board as (select pl.name, pl.sid = p_sid as me, coalesce(wk.pts, 0) as pts, coalesce(wk.days, 0) as days, wk.today, (select count(*) from won where won.sid = pl.sid) as wins
            from pl cross join w left join wk on wk.sid = pl.sid and wk.a = w.a)
  select json_build_object('code', l.code, 'name', l.name, 'n', (select count(*) from pl), 'in', mine.yes, 'own', mine.yes and l.owner = p_sid, 'week', (select a from w),
    'rows', case when mine.yes then (select json_agg(json_build_object('name', b.name, 'me', b.me, 'pts', b.pts, 'days', b.days, 'today', b.today, 'wins', b.wins) order by b.pts desc, b.days desc, lower(b.name)) from board b) end,
    'last', case when mine.yes then (select json_build_object('name', pl.name, 'me', pl.sid = p_sid, 'pts', won.pts) from won join pl on pl.sid = won.sid join w on won.a = w.a - 7) end)
  from l, mine
$$;
create or replace function public.league_peek(p_code text, p_sid text, p_day date) returns json language sql stable security definer set search_path = '' as $$
  select public.league_view(p_code, p_sid, p_day)
$$;
-- Every league you're in, oldest first
create or replace function public.league_mine(p_sid text, p_day date) returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(public.league_view(p.code, p_sid, p_day) order by p.at), '[]'::json) from public.league_players p where p.sid = p_sid
$$;
create or replace function public.league_join(p_code text, p_sid text, p_me text, p_day date) returns json
language plpgsql security definer set search_path = '' as $$
declare c text; me text := public.league_tidy(p_me, 16); fresh boolean;
begin
  select code into c from public.leagues where code = upper(p_code) for update;
  if c is null then raise exception 'no such league'; end if;
  if char_length(me) < 2 then raise exception 'bad name'; end if;
  if exists (select 1 from public.league_players where code = c and lower(name) = lower(me) and sid <> p_sid) then raise exception 'name taken'; end if;
  fresh := not exists (select 1 from public.league_players where code = c and sid = p_sid);
  if fresh and (select count(*) from public.league_players where code = c) >= 50 then raise exception 'league full'; end if;
  if fresh and (select count(*) from public.league_players where sid = p_sid) >= 10 then raise exception 'too many leagues'; end if;
  insert into public.league_players (code, sid, name) values (c, p_sid, me) on conflict (code, sid) do update set name = excluded.name;
  return public.league_view(c, p_sid, p_day);
end $$;
create or replace function public.league_make(p_sid text, p_name text, p_me text, p_day date) returns json
language plpgsql security definer set search_path = '' as $$
declare c text; b bytea; nm text := public.league_tidy(p_name, 24);
begin
  if char_length(nm) < 2 then raise exception 'bad league name'; end if;
  if (select count(*) from public.league_players where sid = p_sid) >= 10 then raise exception 'too many leagues'; end if;
  loop
    b := uuid_send(gen_random_uuid());
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, i) % 31 + 1, 1), '') into c from generate_series(0, 5) i;
    exit when not exists (select 1 from public.leagues where code = c);
  end loop;
  insert into public.leagues (code, name, owner) values (c, nm, p_sid);
  return public.league_join(c, p_sid, p_me, p_day);
end $$;
-- Leave, or if you started the league, take somebody out by name. The last one out closes it, and if the starter leaves the next longest player runs it
create or replace function public.league_leave(p_code text, p_sid text, p_who text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c text; o text;
begin
  select code, owner into c, o from public.leagues where code = upper(p_code) for update;
  if c is null then return; end if;
  if p_who is null then delete from public.league_players where code = c and sid = p_sid;
  elsif o = p_sid then delete from public.league_players where code = c and lower(name) = lower(p_who) and sid <> p_sid; end if;
  if not exists (select 1 from public.league_players where code = c) then delete from public.leagues where code = c;
  elsif not exists (select 1 from public.league_players where code = c and sid = o) then
    update public.leagues set owner = (select sid from public.league_players where code = c order by at, sid limit 1) where code = c; end if;
end $$;
revoke execute on function public.league_tidy(text, integer), public.league_view(text, text, date), public.league_peek(text, text, date), public.league_mine(text, date), public.league_join(text, text, text, date), public.league_make(text, text, text, date), public.league_leave(text, text, text) from public, anon, authenticated;
grant execute on function public.league_peek(text, text, date), public.league_mine(text, date), public.league_join(text, text, text, date), public.league_make(text, text, text, date), public.league_leave(text, text, text) to anon, authenticated;

-- The daily (2026-12-30): a par 3, a par 4 and a par 5, up to 100 each. One round per browser per day, no account needed.
-- Nobody can write here. The score function plays the taps back, works out the score and adds the row.
create table if not exists public.trio_rounds (
  day   date not null,
  sid   text not null check (char_length(sid) between 8 and 40),
  name  text check (name is null or char_length(name) <= 16),
  score numeric(5,2) not null check (score between 0 and 300),
  fts   real[] not null check (cardinality(fts) = 3),     -- feet from the cup on each hole. 999 is lost
  moves jsonb not null check (octet_length(moves::text) < 1000),
  at    timestamptz not null default now(),
  primary key (day, sid)
);
create index if not exists trio_rounds_board on public.trio_rounds (day, score desc);
alter table public.trio_rounds enable row level security;
revoke all on public.trio_rounds from anon, authenticated;
grant all on public.trio_rounds to service_role;
-- The day's board, or the week's (Monday to Sunday, UTC, every daily added up): the top 10, how many played, how many you beat and your own row. It never returns a sid
create or replace function public.trio_board(p_day date, p_sid text, p_week boolean default false) returns json
language sql stable security definer set search_path = '' as $$
  with w as (select case when p_week then date_trunc('week', p_day::timestamp)::date else p_day end as a),
  t as (select r.sid, sum(r.score) as score, count(*) as days, min(r.at) as at, (array_agg(r.name order by r.day desc))[1] as name
        from public.trio_rounds r, w where r.day >= w.a and r.day <= case when p_week then w.a + 6 else w.a end group by r.sid),
  p as (select t.*, rank() over (order by t.score desc) as place, coalesce(t.sid = p_sid, false) as mine from t),
  me as (select * from p where mine)
  select json_build_object('n', (select count(*) from p), 'beat', (select count(*) from p, me where p.score < me.score),
    'me', (select json_build_object('place', place, 'name', name, 'score', score, 'days', days) from me),
    'top', (select coalesce(json_agg(json_build_object('place', q.place, 'name', q.name, 'score', q.score, 'days', q.days, 'me', q.mine) order by q.place, q.at), '[]'::json) from (select * from p order by place, at limit 10) q))
$$;
revoke execute on function public.trio_board(date, text, boolean) from public;
grant execute on function public.trio_board(date, text, boolean) to anon, authenticated, service_role;
