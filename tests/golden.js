// npm run golden:record, then (after refactoring) npm run golden:compare.
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const mode = process.argv[2];
if (mode !== "record" && mode !== "compare") throw new Error("use record or compare");
if (mode === "record") fs.rmSync(path.join(__dirname, "golden"), { recursive: true, force: true });
const run = spawnSync("npm", ["test"], { stdio: "inherit", shell: true, env: { ...process.env, GOLDEN: mode } });
process.exit(run.status ?? 1);
