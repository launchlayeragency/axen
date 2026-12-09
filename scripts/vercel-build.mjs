import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

function run(script, args) {
  const result = spawnSync(process.execPath, [resolve(script), ...args], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("node_modules/prisma/build/index.js", ["generate"]);

if (process.env.VERCEL_ENV === "production") {
  run("node_modules/prisma/build/index.js", ["migrate", "deploy"]);
}

run("node_modules/next/dist/bin/next", ["build"]);
