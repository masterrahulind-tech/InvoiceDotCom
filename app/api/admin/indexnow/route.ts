import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin-auth";
import {
  getDefaultPublicUrls,
  getIndexNowConfig,
  submitToIndexNow,
} from "@/lib/indexnow";

const submitSchema = z.object({
  urls: z.array(z.string().trim().min(1)).max(500).optional(),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const config = getIndexNowConfig();
  return NextResponse.json({
    host: config.host,
    keyLocation: config.keyLocation,
    defaultUrls: getDefaultPublicUrls(),
    note: "IndexNow notifies Bing, Yandex, Naver, Seznam, Yep, and Copilot. Google does not support IndexNow; use Google Search Console + /sitemap.xml for Google.",
  });
}

export async function POST(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    let urls: string[] | undefined;
    const rawText = await request.text();
    if (rawText.trim()) {
      const body = JSON.parse(rawText);
      const parsed = submitSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid URL list", details: parsed.error.flatten() },
          { status: 400 }
        );
      }
      urls = parsed.data.urls;
    }

    const result = await submitToIndexNow(urls);
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error("IndexNow submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit URLs to IndexNow" },
      { status: 500 }
    );
  }
}
