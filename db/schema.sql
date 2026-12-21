-- Edenbridge cloud saves (docs/SERVER_PLAN.md, phase 1). Run once in the Neon
-- SQL editor after creating the database. One city per account for now.

create table if not exists cities (
  owner_id   text primary key,          -- the Clerk user id
  state      jsonb not null,            -- the whole GameState, as the browser saves it
  version    integer not null,          -- 1 for the first save, +1 per save (optimistic lock)
  updated_at timestamptz not null default now()
);
