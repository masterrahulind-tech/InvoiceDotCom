import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [feedbacks, settings] = await Promise.all([
      prisma.customerFeedback.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.restaurantSettings.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
      }),
    ]);

    const total = feedbacks.length;
    const avgRating =
      total > 0
        ? Math.round((feedbacks.reduce((s, f) => s + f.rating, 0) / total) * 10) / 10
        : 0;
    const googleRedirects = feedbacks.filter((f) => f.redirectedToGoogle).length;
    const lowRatings = feedbacks.filter((f) => f.rating <= 3).length;

    return NextResponse.json({
      feedbacks,
      googleReviewUrl: settings?.googleReviewUrl || "",
      summary: {
        total,
        avgRating,
        googleRedirects,
        lowRatings,
      },
    });
  } catch (error) {
    console.error("GET /api/restaurant/reviews error:", error);
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}
