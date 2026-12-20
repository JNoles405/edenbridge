@AGENTS.md

# Edenbridge

A browser-based city-builder game. Design: `docs/GAME_DESIGN.md`.

## Handover and tracking

- **Read `HANDOVER.md` first.** It records how the work is run, decisions, traps already paid for, and what is outstanding.
- `HANDOVER.md` is updated **in the same commit as the code it describes**.
- Qoder project id: `2e8f958e-29d1-41c9-91ab-048ed09730d5`. Qoder is updated alongside `HANDOVER.md` (status, todos for Outstanding items, a daily log entry per working session).

## Hard rules

- `src/game/` is pure TypeScript: no React, no DOM, never reads the clock. Time is passed in as `now`.
- Commands return `{ ok, state }` or `{ ok: false, error }` and never mutate their input.
- Run `npm test`, `npx tsc --noEmit` and `npm run lint` before committing.
