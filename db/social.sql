-- Edenbridge social features (docs/SERVER_PLAN.md, phase 3). Run once in the
-- Neon SQL editor after db/schema.sql. Each table matches a part of the
-- SocialStore interface in src/server/social.ts.

create table if not exists profiles (
  owner_id   text primary key,
  name       text not null,
  title      text not null,
  residents  integer not null,
  townhall   integer not null,
  guild_id   integer,
  updated_at timestamptz not null default now()
);
create index if not exists profiles_recent on profiles (updated_at desc);
create index if not exists profiles_guild on profiles (guild_id);

create table if not exists helps (
  helper  text not null,
  target  text not null,
  day     integer not null,           -- days since 1970 (UTC)
  claimed boolean not null default false,
  primary key (helper, target, day)
);
create index if not exists helps_target on helps (target, claimed);

create table if not exists guilds (
  id         serial primary key,
  name       text not null,
  tag        text not null,
  created_by text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists guilds_name on guilds (lower(name));

create table if not exists offers (
  id          serial primary key,
  seller      text not null,
  give        text not null,
  give_amount integer not null,
  want        text not null,
  want_amount integer not null,
  created_at  timestamptz not null default now(),
  taker       text,
  taken_at    timestamptz,
  settled     boolean not null default false,
  cancelled   boolean not null default false
);
create index if not exists offers_open on offers (created_at desc) where taker is null and not cancelled;
create index if not exists offers_seller on offers (seller);

create table if not exists invites (
  invitee  text primary key,          -- a player accepts one invite, ever
  inviter  text not null,
  at       timestamptz not null default now(),
  rewarded boolean not null default false
);
create index if not exists invites_inviter on invites (inviter, rewarded);

-- Guild projects: members pour goods (counted at their trade value) into the
-- guild's project; each time it fills, the guild goes up a level.
alter table guilds add column if not exists level integer not null default 0;
alter table guilds add column if not exists progress integer not null default 0;

-- Gifts between players: one a day from each sender.
create table if not exists gifts (
  id        serial primary key,
  sender    text not null,
  recipient text not null,
  good      text not null,
  amount    integer not null,
  day       integer not null,
  claimed   boolean not null default false
);
create unique index if not exists gifts_one_a_day on gifts (sender, day);
create index if not exists gifts_recipient on gifts (recipient, claimed);

create index if not exists profiles_residents on profiles (residents desc);
