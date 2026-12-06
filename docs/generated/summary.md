# Commit summaries

## chore: move the primary app to 0040444.xyz

- Set the canonical app URL and browser metadata to the primary Cloudflare Pages address.
- Document the original public copy and keep its existing route.

## feat: launch the local LLM VRAM calculator

- Add architecture-aware memory estimates, quantized KV savings, hardware fits, and ready-to-copy local runtime commands.
- Persist model setups and hardware profiles and support sharing and JSON backup.
- Configure offline PWA assets, GitHub Pages Actions, and the Z4 reverse proxy.

## fix: bypass caching for the public service worker

- Prevent browser and Cloudflare caches from holding the service worker script between deployments. Keep immutable caching for the generated, fingerprinted assets.

## chore: package Focus Planner for Z4

- Use Focus Planner consistently for the web, PWA, and Android display names.
- Package the static build with Nginx and add the Focus Planner virtual host for the shared Cloudflare Tunnel.
- Verify the Android config resolves the same name, and check the production build, manifest, and service worker.

## feat: build the standalone 004044 app chassis

- Set up Vite, React, TypeScript, Tailwind, auto-updating PWA assets, and a Capacitor Android skeleton.
- Build a working focus planner that demonstrates telemetry, synthesized sound, persistent storage, and JSON backup and restore.
- Add reusable theme, shell, registry, related-tool, footer, support, and privacy components.
- Document static hosting and Android setup, provide a registry entry example, and add a manual GitHub Pages workflow.
- Verified source-map-free root and subpath builds, the browser's JSON round trip, offline calculation after stopping the preview server, and Capacitor Android scaffolding and sync. The Android package ID uses a letter-led segment so Capacitor accepts it.
- Scoped patched transitive dependencies to Capacitor CLI and Workbox. Verified npm audit reported zero vulnerabilities.

## feat: link the independent tool mirrors

- Add reciprocal links between the Cloudflare and Vercel copies.
- Package the ten AI and Hardware apps for the shared Workers Static Assets deployment.

## chore: serve the category through the wildcard router

- Remove direct Custom Domain declarations from the shared category deployment.
- Document the apps-router service binding and keep the category recovery origin.
