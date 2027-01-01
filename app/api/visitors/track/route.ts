import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const trackSchema = z.object({
  visitorKey: z.string().trim().min(6).max(120).optional(),
  pagePath: z.string().trim().max(300).optional(),
  referrer: z.string().trim().max(500).optional().nullable(),
  deviceName: z.string().trim().max(120).optional().nullable(),
  latitude: z.number().finite().optional().nullable(),
  longitude: z.number().finite().optional().nullable(),
  name: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(160).optional().nullable(),
  businessName: z.string().trim().max(160).optional().nullable(),
  source: z.string().trim().max(40).optional().nullable(),
});

function parseUserAgent(ua: string) {
  let os = "Unknown OS";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10/11";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android\s*([\d.]+)?/i.test(ua)) {
    const m = ua.match(/Android\s*([\d.]+)?/i);
    os = m?.[1] ? `Android ${m[1]}` : "Android";
  } else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Unknown Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Google Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  let deviceName = "Desktop / Laptop";
  if (/iPhone/i.test(ua)) deviceName = "iPhone";
  else if (/iPad/i.test(ua)) deviceName = "iPad";
  else if (/Android/i.test(ua) && /Mobile/i.test(ua)) {
    const model = ua.match(/;\s*([^;)]+)\s+Build\//i)?.[1]?.trim();
    deviceName = model ? `Android (${model})` : "Android Mobile";
  } else if (/Android/i.test(ua)) deviceName = "Android Tablet";
  else if (/Macintosh/i.test(ua)) deviceName = "MacBook / Mac";
  else if (/Windows/i.test(ua)) deviceName = "Windows PC";

  return { os, browser, deviceName };
}

function getClientIp(req: NextRequest): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    null
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const d = parsed.data;
    const ua = req.headers.get("user-agent") || "";
    const ipAddress = getClientIp(req);
    const uaInfo = parseUserAgent(ua);

    const visitorKey =
      d.visitorKey ||
      createHash("sha256")
        .update(`${ipAddress || "local"}|${ua}`)
        .digest("hex")
        .slice(0, 24);

    const headerCity = req.headers.get("x-vercel-ip-city")
      ? decodeURIComponent(req.headers.get("x-vercel-ip-city") || "")
      : null;
    const headerRegion = req.headers.get("x-vercel-ip-country-region") || null;
    const headerCountry =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      null;
    const headerLat = req.headers.get("x-vercel-ip-latitude")
      ? Number(req.headers.get("x-vercel-ip-latitude"))
      : null;
    const headerLng = req.headers.get("x-vercel-ip-longitude")
      ? Number(req.headers.get("x-vercel-ip-longitude"))
      : null;

    const latitude = d.latitude ?? (headerLat && !Number.isNaN(headerLat) ? headerLat : null);
    const longitude = d.longitude ?? (headerLng && !Number.isNaN(headerLng) ? headerLng : null);
    const locationSource =
      d.latitude != null && d.longitude != null
        ? "BROWSER_GPS"
        : headerCity || headerCountry
        ? "IP_HEADERS"
        : null;

    const cleanEmail = d.email ? d.email.trim().toLowerCase() : null;
    if (d.source === "subscribe" && cleanEmail) {
      const duplicate = await prisma.visitorLead.findFirst({
        where: { email: { equals: cleanEmail, mode: "insensitive" } },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { ok: false, duplicate: true, error: "This email is already subscribed!" },
          { status: 409 }
        );
      }
    }

    const hasLeadInfo = Boolean(d.name || d.phone || cleanEmail || d.businessName);
    const existing = await prisma.visitorLead.findUnique({
      where: { visitorKey },
      select: { id: true, leadStatus: true },
    });

    if (!existing) {
      const created = await prisma.visitorLead.create({
        data: {
          visitorKey,
          ipAddress,
          deviceName: d.deviceName || uaInfo.deviceName,
          browser: uaInfo.browser,
          os: uaInfo.os,
          userAgent: ua.slice(0, 400) || null,
          city: headerCity,
          region: headerRegion,
          country: headerCountry,
          latitude,
          longitude,
          locationSource,
          pagePath: d.pagePath || "/",
          referrer: d.referrer || null,
          name: d.name || null,
          phone: d.phone || null,
          email: cleanEmail,
          businessName: d.businessName || null,
          leadStatus: hasLeadInfo ? "LEAD" : "VISITOR",
        },
        select: { id: true, visitCount: true, leadStatus: true },
      });
      return NextResponse.json({ ok: true, visitor: created }, { status: 201 });
    }

    const updated = await prisma.visitorLead.update({
      where: { id: existing.id },
      data: {
        ipAddress: ipAddress || undefined,
        deviceName: d.deviceName || uaInfo.deviceName,
        browser: uaInfo.browser,
        os: uaInfo.os,
        ...(headerCity ? { city: headerCity } : {}),
        ...(headerRegion ? { region: headerRegion } : {}),
        ...(headerCountry ? { country: headerCountry } : {}),
        ...(latitude != null ? { latitude } : {}),
        ...(longitude != null ? { longitude } : {}),
        ...(locationSource ? { locationSource } : {}),
        ...(d.pagePath ? { pagePath: d.pagePath } : {}),
        ...(d.name ? { name: d.name } : {}),
        ...(d.phone ? { phone: d.phone } : {}),
        ...(cleanEmail ? { email: cleanEmail } : {}),
        ...(d.businessName ? { businessName: d.businessName } : {}),
        ...(hasLeadInfo && existing.leadStatus === "VISITOR" ? { leadStatus: "LEAD" } : {}),
        visitCount: { increment: 1 },
        lastSeenAt: new Date(),
      },
      select: { id: true, visitCount: true, leadStatus: true },
    });

    return NextResponse.json({ ok: true, visitor: updated });
  } catch (error) {
    console.error("POST /api/visitors/track error:", error);
    return NextResponse.json({ error: "Failed to track visitor" }, { status: 500 });
  }
}
