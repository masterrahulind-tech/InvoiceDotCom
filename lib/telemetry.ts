import { prisma } from "./prisma";

export function parseDeviceName(ua: string): string {
  if (!ua) return "Unknown Device";
  if (ua.includes("Electron") || ua.includes("IDC")) return "IDC Windows Desktop";

  let os = "Unknown OS";
  if (ua.includes("Windows NT 10")) os = "Windows 10/11";
  else if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone")) os = "iPhone (iOS)";
  else if (ua.includes("iPad")) os = "iPad (iPadOS)";
  else if (ua.includes("Mac OS X")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";

  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/")) browser = "Safari";

  return `${os} · ${browser}`;
}

export function extractRequestTelemetry(request: Request) {
  const fwd = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const ipAddress = (fwd ? fwd.split(",")[0].trim() : realIp || "127.0.0.1").slice(0, 64);

  const userAgent = (request.headers.get("user-agent") || "").slice(0, 280);
  const deviceName = parseDeviceName(userAgent);

  const city = request.headers.get("x-vercel-ip-city");
  const region = request.headers.get("x-vercel-ip-country-region");
  const country = request.headers.get("x-vercel-ip-country");
  const locParts = [city, region, country].filter(Boolean);
  const location =
    locParts.length > 0
      ? decodeURIComponent(locParts.join(", "))
      : ipAddress === "127.0.0.1" || ipAddress === "::1"
      ? "Localhost"
      : "Unknown Location";

  return { ipAddress, deviceName, location, userAgent };
}

export async function recordTelemetry(params: {
  userId?: string | null;
  businessProfileId?: string | null;
  eventType: "LOGIN" | "SIGNUP" | "PAYMENT" | "POS_ORDER" | "SUBSCRIPTION";
  request: Request;
  amount?: number | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const { ipAddress, deviceName, location, userAgent } = extractRequestTelemetry(params.request);
    await prisma.clientTelemetry.create({
      data: {
        userId: params.userId || null,
        businessProfileId: params.businessProfileId || null,
        eventType: params.eventType,
        ipAddress,
        deviceName,
        location,
        userAgent,
        amount: typeof params.amount === "number" ? params.amount : null,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  } catch (err) {
    console.error("Telemetry log skipped:", err);
  }
}
