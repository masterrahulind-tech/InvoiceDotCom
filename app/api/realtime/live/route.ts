import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getActiveBusinessContext } from "@/lib/auth";
import { getNeonRealtimeServer, liveFeedQuery } from "@/lib/neon-realtime";

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.NEON_REALTIME_SECRET || !process.env.NEON_REALTIME_URL) {
      return NextResponse.json(
        { error: "Neon Realtime is not configured" },
        { status: 503 }
      );
    }

    const realtime = getNeonRealtimeServer();
    const sealedQuery = await realtime.seal({
      query: liveFeedQuery(ctx.activeProfileId),
    });

    return NextResponse.json({
      sealedQuery,
      realtimeUrl: process.env.NEON_REALTIME_URL,
      businessProfileId: ctx.activeProfileId,
    });
  } catch (error) {
    console.error("GET /api/realtime/live error:", error);
    return NextResponse.json({ error: "Failed to seal live query" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : `Live Sync Event #${Math.floor(100 + Math.random() * 900)}`;
    const amount = Number.isFinite(Number(body?.amount)) ? Number(body.amount) : 0;
    const id = crypto.randomUUID();

    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO realtime_live_feed (id, business_profile_id, title, amount)
      VALUES (${id}, ${ctx.activeProfileId}, ${title}, ${amount})
      RETURNING id, business_profile_id, title, amount, created_at
    `;

    return NextResponse.json({ row: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/realtime/live error:", error);
    return NextResponse.json({ error: "Failed to insert live row" }, { status: 500 });
  }
}
