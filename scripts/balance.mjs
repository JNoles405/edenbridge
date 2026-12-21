// Runs the balance bot (src/sim) and writes docs/balance-runs.md.
// BALANCE_DAYS=30 npm run balance for longer runs. Sets BALANCE so the test is not skipped.
import { spawnSync } from "node:child_process";

const r = spawnSync("npx", ["vitest", "run", "src/sim"], { stdio: "inherit", shell: true, env: { ...process.env, BALANCE: "1" } });
process.exit(r.status ?? 1);
