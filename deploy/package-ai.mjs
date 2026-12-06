import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { aiApps } from "./ai-apps.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const workspace = resolve(project, "..");
const args = process.argv.slice(2);
const config = JSON.parse(readFileSync(join(project, "wrangler.jsonc"), "utf8"));
if (args[0] === "--stage" && args.length === 1) {
  config.routes = [];
} else if (args.length) {
  assert.ok(args.every((slug) => aiApps.includes(slug)), "Unknown AI & Hardware app");
  config.routes = config.routes.filter(({ pattern }) => args.includes(pattern.split(".")[0]));
}
const staging = mkdtempSync(join(tmpdir(), "ai-tools-release-"));
mkdirSync(join(staging, "deploy"));
for (const filename of ["ai-worker.mjs", "ai-apps.mjs"]) {
  cpSync(join(project, "deploy", filename), join(staging, "deploy", filename));
}
for (const slug of aiApps) {
  const dist = join(workspace, slug, "dist");
  for (const file of ["index.html", "manifest.webmanifest", "sw.js"]) {
    assert.ok(existsSync(join(dist, file)), "Build " + slug + " before packaging the release");
  }
  cpSync(dist, join(staging, ".ai-assets", slug), { recursive: true });
}
const configPath = join(staging, "wrangler.jsonc");
writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
console.log(configPath);
