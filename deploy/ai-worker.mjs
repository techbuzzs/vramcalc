import { aiApps } from "./ai-apps.mjs";

const publicHosts = new Map(aiApps.map((slug) => [slug + ".004044.xyz", slug]));
const recoveryHost = "ai-tools.techbuzzs-004044.workers.dev";

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    const url = new URL(request.url);
    let app = publicHosts.get(url.hostname);
    let pathname = url.pathname;
    if (url.hostname === recoveryHost) {
      app = "vramcalc";
      // The recovery origin also exposes files by app for release checks.
      const explicit = /^\/__ai\/([a-z0-9-]+)(\/.*)$/.exec(pathname);
      if (explicit) {
        app = aiApps.includes(explicit[1]) ? explicit[1] : undefined;
        pathname = explicit[2];
      }
    }
    if (!app) return new Response("Unknown AI & Hardware app", { status: 404 });
    if (/%(?:2f|5c)/i.test(pathname)) return new Response("Invalid asset path", { status: 400 });

    url.pathname = "/" + app + (pathname === "/" ? "/index.html" : pathname);
    return env.ASSETS.fetch(new Request(url, request));
  },
};
