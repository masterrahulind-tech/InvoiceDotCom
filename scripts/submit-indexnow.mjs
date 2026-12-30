const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://idc.saveragraphics.com"
).replace(/\/$/, "");
const INDEXNOW_KEY = (
  process.env.INDEXNOW_KEY || "923ed9bf2e4b4892a8f92d1fe1ac1044"
).trim();

const parsed = new URL(SITE_URL);
const host = parsed.host;
const keyLocation = `${parsed.origin}/${INDEXNOW_KEY}.txt`;

const urlList = [
  "/",
  "/about",
  "/resources",
  "/resources/gst-e-invoicing-small-businesses",
  "/resources/speed-up-invoice-payment-cycles",
  "/resources/inventory-management-best-practices",
  "/privacy-policy",
  "/terms",
  "/security",
  "/refund-policy",
  "/signup",
  "/login",
].map((path) => `${parsed.origin}${path}`);

async function main() {
  console.log(`Submitting ${urlList.length} URLs to IndexNow for host: ${host}`);
  console.log(`Key location: ${keyLocation}`);

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key: INDEXNOW_KEY,
      keyLocation,
      urlList,
    }),
  });

  console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
  if (!res.ok && res.status !== 202) {
    console.error(await res.text());
    process.exit(1);
  }
  console.log("Done! Bing, Copilot, Yandex, Naver, Seznam, and Yep notified.");
}

main().catch((err) => {
  console.error("IndexNow submission failed:", err);
  process.exit(1);
});
