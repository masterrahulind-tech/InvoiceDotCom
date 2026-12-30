import { RESOURCE_ARTICLES } from "@/lib/resources/articles";
import { SITE_URL } from "@/lib/seo";

const DEFAULT_INDEXNOW_KEY = "923ed9bf2e4b4892a8f92d1fe1ac1044";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export function getIndexNowConfig() {
  const key = (process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();
  const parsedSite = new URL(SITE_URL);
  return {
    key,
    host: parsedSite.host,
    origin: parsedSite.origin,
    keyLocation: `${parsedSite.origin}/${key}.txt`,
  };
}

export function getDefaultPublicUrls(): string[] {
  const { origin } = getIndexNowConfig();
  const staticPaths = [
    "/",
    "/about",
    "/resources",
    "/privacy-policy",
    "/terms",
    "/security",
    "/refund-policy",
    "/signup",
    "/login",
  ];
  const articlePaths = RESOURCE_ARTICLES.map((a) => `/resources/${a.slug}`);
  return [...staticPaths, ...articlePaths].map((p) => `${origin}${p}`);
}

export interface IndexNowResult {
  ok: boolean;
  status: number;
  submittedCount: number;
  host: string;
  keyLocation: string;
  urlList: string[];
  message: string;
}

export async function submitToIndexNow(inputUrls?: string[]): Promise<IndexNowResult> {
  const { key, host, origin, keyLocation } = getIndexNowConfig();

  const rawUrls =
    inputUrls && inputUrls.length > 0 ? inputUrls : getDefaultPublicUrls();

  // Only allow valid URLs belonging to our verified host (prevents SSRF/abuse)
  const validUrls = Array.from(
    new Set(
      rawUrls
        .map((u) => u.trim())
        .filter((u) => {
          try {
            const parsed = new URL(u, origin);
            return parsed.host === host && (parsed.protocol === "https:" || parsed.protocol === "http:");
          } catch {
            return false;
          }
        })
        .map((u) => new URL(u, origin).toString())
    )
  ).slice(0, 10000);

  if (validUrls.length === 0) {
    return {
      ok: false,
      status: 400,
      submittedCount: 0,
      host,
      keyLocation,
      urlList: [],
      message: "No valid URLs matched the configured site host.",
    };
  }

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation,
      urlList: validUrls,
    }),
  });

  // IndexNow returns 200 (OK) or 202 (Accepted - key validation pending)
  const ok = response.status === 200 || response.status === 202;
  const responseText = ok ? "" : (await response.text()).slice(0, 300);

  return {
    ok,
    status: response.status,
    submittedCount: validUrls.length,
    host,
    keyLocation,
    urlList: validUrls,
    message: ok
      ? response.status === 202
        ? "URLs accepted by IndexNow (key verification pending)."
        : "URLs submitted to IndexNow (Bing, Yandex, Naver, Seznam, Yep, Copilot)."
      : `IndexNow returned HTTP ${response.status}: ${responseText || response.statusText}`,
  };
}
