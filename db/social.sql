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
