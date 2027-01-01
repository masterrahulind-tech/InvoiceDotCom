import { createRealtime, rawSql } from "@neon/realtime/server";

export interface LiveFeedRow {
  id: string;
  business_profile_id: string;
  title: string;
  amount: number;
  created_at: string;
}

export function getRealtimeDbName(): string {
  try {
    const u = new URL(process.env.DATABASE_URL || "");
    const db = u.pathname.replace(/^\//, "");
    return db || "neondb";
  } catch {
    return "neondb";
  }
}

export function getNeonRealtimeServer() {
  return createRealtime({
    secret: process.env.NEON_REALTIME_SECRET!,
    db: getRealtimeDbName(),
  });
}

export function liveFeedQuery(businessProfileId: string) {
  return rawSql<LiveFeedRow>(
    `SELECT id, business_profile_id, title, amount, created_at FROM realtime_live_feed WHERE business_profile_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [businessProfileId]
  );
}
