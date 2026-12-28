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
-- The town crest (src/game/crest.ts), a six-character code. Added after launch, so added this way.
alter table profiles add column if not exists crest text;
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

-- Guild wars: goods given to a guild project also count, by week, towards the
-- guild war. The top three guilds' givers each claim a prize once.
create table if not exists war_gifts (
  id       serial primary key,
  owner_id text not null,
  guild_id integer not null,
  week     integer not null,
  value    integer not null
);
create index if not exists war_gifts_week on war_gifts (week, guild_id);
create index if not exists war_gifts_owner on war_gifts (owner_id, week);
create table if not exists war_claims (
  owner_id text not null,
  week     integer not null,
  primary key (owner_id, week)
);

-- The auction house. A bid's coins leave the bidder's town at once; a beaten
-- bid is written to refunds in the same statement and paid back on settling.
create table if not exists lots (
  id             serial primary key,
  seller         text not null,
  good           text not null,
  amount         integer not null,
  min_bid        integer not null,
  ends_at        timestamptz not null,
  high_bid       integer not null default 0,
  high_bidder    text,
  buyer_settled  boolean not null default false,
  seller_settled boolean not null default false
);
create index if not exists lots_open on lots (ends_at);
create index if not exists lots_seller on lots (seller, seller_settled);
create index if not exists lots_bidder on lots (high_bidder, buyer_settled);
create table if not exists refunds (
  id      serial primary key,
  bidder  text not null,
  amount  integer not null,
  claimed boolean not null default false
);
create index if not exists refunds_bidder on refunds (bidder, claimed);

-- Disaster relief: a town in trouble calls for help for a day; each sender may
-- relieve each town once a day.
create table if not exists pleas (
  owner_id text primary key,
  kind     text not null,
  at       timestamptz not null,
  until    timestamptz not null
);
create index if not exists pleas_until on pleas (until desc);
create table if not exists relief (
  id        serial primary key,
  sender    text not null,
  recipient text not null,
  good      text not null,
  amount    integer not null,
  day       integer not null,
  claimed   boolean not null default false
);
create unique index if not exists relief_once_a_day on relief (sender, recipient, day);
create index if not exists relief_recipient on relief (recipient, claimed);

-- Player caravans (src/game/convoys.ts): goods on the road between two towns,
-- arriving after the journey; CONVOYS_PER_DAY from each sender a day.
create table if not exists convoys (
  id        serial primary key,
  sender    text not null,
  recipient text not null,
  good      text not null,
  amount    integer not null,
  sent_at   timestamptz not null,
  arrive_at timestamptz not null,
  day       integer not null,
  claimed   boolean not null default false
);
create index if not exists convoys_sender_day on convoys (sender, day);
create index if not exists convoys_recipient on convoys (recipient, claimed);
create index if not exists convoys_road on convoys (arrive_at);

-- Guild phrases, requests for goods and fairs (src/server/together.ts).
create table if not exists guild_notes (
  id       serial primary key,
  guild_id integer not null,
  owner_id text not null,
  phrase   text not null,
  at       timestamptz not null
);
create index if not exists guild_notes_guild on guild_notes (guild_id, id desc);
create index if not exists guild_notes_owner on guild_notes (owner_id, at);
create table if not exists asks (
  id       serial primary key,
  owner_id text not null,
  good     text not null,
  amount   integer not null,
  filled   integer not null default 0,
  at       timestamptz not null,
  until    timestamptz not null,
  day      integer not null
);
create index if not exists asks_until on asks (until);
create index if not exists asks_owner on asks (owner_id, day);
create table if not exists ask_loads (
  id       serial primary key,
  owner_id text not null,
  sender   text not null,
  good     text not null,
  amount   integer not null,
  claimed  boolean not null default false
);
create index if not exists ask_loads_owner on ask_loads (owner_id, claimed);
create table if not exists fairs (
  id       serial primary key,
  host     text not null,
  theme    text not null,
  opens_at timestamptz not null,
  ends_at  timestamptz not null,
  settled  boolean not null default false
);
create index if not exists fairs_ends on fairs (ends_at);
create index if not exists fairs_host on fairs (host, settled);
create table if not exists fair_stalls (
  id      serial primary key,
  fair_id integer not null,
  sender  text not null,
  kind    text not null,
  size    integer not null,
  settled boolean not null default false
);
create unique index if not exists fair_stalls_one on fair_stalls (fair_id, sender);
create index if not exists fair_stalls_sender on fair_stalls (sender, settled);

-- Guild wonders: one big building a whole guild raises, stage by stage.
-- `stage` counts stages whose goods are in; got0..2 is what the next one has.
create table if not exists guild_wonders (
  id       serial primary key,
  guild_id integer not null,
  kind     text not null,
  scale    integer not null,
  stage    integer not null default 0,
  got0     integer not null default 0,
  got1     integer not null default 0,
  got2     integer not null default 0,
  ready_at timestamptz not null
);
create unique index if not exists guild_wonders_one on guild_wonders (guild_id, kind);
create table if not exists wonder_givers (
  guild_id integer not null,
  kind     text not null,
  owner_id text not null,
  value    integer not null default 0,
  claimed  boolean not null default false,
  primary key (guild_id, kind, owner_id)
);
create index if not exists wonder_givers_owner on wonder_givers (owner_id, claimed);

-- Alerts sent while the game is closed (src/server/alerts.ts).
create table if not exists alert_keys (
  id          integer primary key,
  public_key  text not null,
  private_key text not null
);
create table if not exists alert_devices (
  endpoint text primary key,
  owner_id text not null,
  p256dh   text not null,
  auth     text not null,
  groups   text not null,
  quiet    boolean not null default true,
  tz       text not null default 'UTC'
);
create index if not exists alert_devices_owner on alert_devices (owner_id);
create table if not exists alerts (
  id       serial primary key,
  owner_id text not null,
  at       timestamptz not null,
  grp      text not null,
  title    text not null,
  body     text not null,
  tag      text not null,
  plan     boolean not null default true
);
create index if not exists alerts_at on alerts (at);
create index if not exists alerts_owner on alerts (owner_id, plan);

-- Scenario stars, the town of the day and made scenarios (game/record.ts).
create table if not exists records (
  owner_id text primary key,
  data     jsonb not null
);

-- The maker's desk (src/server/desk.ts): steps counted with no name beside
-- them, notes from players, and faults seen in their browsers.
create table if not exists tallies (
  day  integer not null,
  what text not null,
  n    integer not null default 0,
  primary key (day, what)
);
create table if not exists notes (
  id       serial primary key,
  owner_id text,
  kind     text not null,
  words    text not null,
  about    text not null default '',
  at       timestamptz not null,
  done     boolean not null default false
);
create index if not exists notes_at on notes (at);
create table if not exists faults (
  words text primary key,
  n     integer not null default 1,
  last  timestamptz not null
);

-- The weekend contest (src/server/tour.ts): who holds which seat, and what each player scored in each round.
create table if not exists tour_entries (
  week   integer not null,
  slot   integer not null,
  team   text not null,
  name   text not null,
  joined integer not null default 0,
  primary key (week, slot)
);
create unique index if not exists tour_entries_team on tour_entries (week, team);
create table if not exists tour_scores (
  week     integer not null,
  round    integer not null,
  owner_id text not null,
  team     text not null,
  best     integer not null default 0,
  tries    integer not null default 0,
  claimed  boolean not null default false,
  primary key (week, round, owner_id)
);
create index if not exists tour_scores_owner on tour_scores (owner_id, claimed);

-- The shared islands (src/server/isle.ts): the island, and the one or two players who build on it.
create table if not exists isles (
  id      serial primary key,
  name    text not null,
  body    jsonb not null,
  version integer not null default 1,
  trips   integer not null default 0,
  asked   text
);
create index if not exists isles_asked on isles (asked);
create table if not exists isle_folk (
  owner_id text primary key,
  isle_id  integer not null,
  seat     integer not null,
  last_at  bigint not null
);
create unique index if not exists isle_folk_seat on isle_folk (isle_id, seat);

-- Hedge mazes open to other players (src/server/maze.ts), and everybody's best time out of each.
create table if not exists mazes (
  owner_id text primary key,
  plan     text not null,
  steps    integer not null,
  at       bigint not null
);
create index if not exists mazes_at on mazes (at desc);
create table if not exists maze_runs (
  owner_id text not null,
  runner   text not null,
  ms       integer not null,
  told     boolean not null default false,
  primary key (owner_id, runner)
);

-- Dice between players (src/server/duel.ts): a table, who sits at it, and the game, dice included.
create table if not exists dice_duels (
  id      serial primary key,
  a       text not null,
  b       text,
  asked   text,
  body    jsonb,
  version integer not null default 1,
  at      bigint not null,
  day     integer not null,
  over    boolean not null default false,
  paid_a  boolean not null default false,
  paid_b  boolean not null default false
);
create index if not exists dice_duels_a on dice_duels (a, day);
create index if not exists dice_duels_b on dice_duels (b, day);
create index if not exists dice_duels_asked on dice_duels (asked) where b is null;
