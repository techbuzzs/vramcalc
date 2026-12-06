# Local LLM VRAM Calculator

The primary app is [https://vramcalc.0040444.xyz](https://vramcalc.0040444.xyz/) on Cloudflare Pages. The [previous public address](https://vramcalc.004044.xyz/) still opens a working copy.

Publish the root build with `npx wrangler pages deploy dist --project-name vramcalc --branch main`.

App #31 in the 004044 directory estimates model weights, KV cache, and runtime memory for local inference. It runs in the browser and works offline after its first successful PWA load.

## Development

Use Node 24 or a supported version from package.json.

```sh
npm install
npx tsc --noEmit
npm run build
npm run dev
```

The default export is a static root build. Set `VITE_BASE_PATH=/vramcalc/` for the default GitHub Pages project URL. The GitHub Actions workflow uses the base path reported by Pages, including the root path when a custom domain is configured.

## Estimate model

- Weights use the nominal effective bits per parameter. Mixed GGUF tensor types can change the real byte count.
- KV cache uses context per sequence × concurrent sequences × layers × KV heads × head dimension × K and V. FP16 uses 2 bytes per element. GGML Q8_0 uses 34 bytes per 32 elements and Q4_0 uses 18 bytes per 32 elements, including scales. Full context is allocated per layer in the estimate.
- The totals use decimal GB. Dedicated and custom capacities are treated as nominal decimal budgets. Unified memory reserves 25% or 4 GB, whichever is larger. Layer estimates assume even memory per layer and sufficient system RAM for any spill.
- Generated commands assume a matching GGUF at `./model.gguf`. llama.cpp allocates the total context pool across parallel slots. Ollama's snippet sets global server options and per-model settings separately.

Sources are the [llama.cpp block layouts](https://github.com/ggml-org/llama.cpp/blob/master/ggml/src/ggml-common.h), [llama-server options](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md), [Ollama local runtime settings](https://docs.ollama.com/faq), [Llama architecture metadata](https://github.com/meta-llama/llama-models/blob/main/models/sku_list.py), and the [Gemma 2 report](https://storage.googleapis.com/deepmind-media/gemma/gemma-2-report.pdf).

## Hosting and Android

On Z4, build and start with `docker compose up -d --build`. Install `deploy/nginx-z4.conf` in the shared Nginx proxy, validate Nginx, and verify the origin with the hostname as the Host header.

GitHub Pages can serve the standard project URL alongside the Z4 deployment. Moving the public hostname to GitHub Pages requires its DNS CNAME to point to the GitHub Pages host and GitHub to provision HTTPS.

The requested Capacitor ID is `xyz.004044.vramcalc`. Capacitor rejects the numeric-only package segment. Choose a letter-led ID such as `xyz.apps004044.vramcalc` before packaging Android.

## Shared AI and Hardware Worker

Build the sibling apps listed in deploy/ai-apps.mjs, then run these commands from this repository.

```powershell
$config = node deploy/package-ai.mjs
npx wrangler deploy --config $config
```

The Worker serves the 004044.xyz hostnames. The corresponding 0040444.xyz hostnames use Vercel.

The apps-router Worker receives public requests on 004044.xyz and forwards them to this category through a service binding. Publish the category asset bundle using the commands above. The category deployment sets no direct public routes. [Router source and release notes](https://github.com/techbuzzs/apps-hub/tree/main/deploy/apps-router)
