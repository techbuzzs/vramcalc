import { APP_CONFIG } from "./appConfig";
import { currentApp, httpsUrl, loadRegistry } from "./registry";

function setCanonical(url: string) {
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute("href", url);
  document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.setAttribute("content", url);
}

export function initializeSeo() {
  document.title = APP_CONFIG.APP_NAME;
  document.querySelector('meta[name="description"]')?.setAttribute("content", APP_CONFIG.APP_TAGLINE);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", APP_CONFIG.APP_NAME);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", APP_CONFIG.APP_TAGLINE);
  const base = new URL(import.meta.env.BASE_URL, window.location.origin);
  document.querySelector('meta[property="og:image"]')?.setAttribute("content", new URL("og-card.png", base).href);
  setCanonical("https://vramcalc.0040444.xyz");

  return loadRegistry().then((apps) => {
    const app = currentApp(apps);
    const primary = app?.status === "live" ? httpsUrl(app.primaryUrl) : undefined;
    if (primary) setCanonical(primary);
    return apps;
  });
}
