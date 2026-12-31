import { prisma } from "@/lib/prisma";

export interface BestSellerStats {
  totalOrderedQty: number;
  orderCount: number;
  revenue: number;
  bestSellerRank: number | null;
  isBestSeller: boolean;
}

/**
 * Computes real-time Best Seller rankings from RestaurantOrderItem history
 * for a single tenant (excluding CANCELLED orders).
 *
 * Sort order:
 *   1. totalOrderedQty DESC
 *   2. orderCount DESC (distinct orders containing the dish)
 *   3. revenue DESC
 *
 * Qualification:
 *   Items with totalOrderedQty > 0 in the top ~30% (min 1, max 5 items).
 */
export async function getBestSellerMap(
  businessProfileId: string
): Promise<Map<string, BestSellerStats>> {
  const rows = await prisma.restaurantOrderItem.findMany({
    where: {
      menuItemId: { not: null },
      order: {
        businessProfileId,
        status: { not: "CANCELLED" },
      },
    },
    select: {
      menuItemId: true,
      orderId: true,
      qty: true,
      unitPrice: true,
    },
  });

  const agg = new Map<
    string,
    { qty: number; orders: Set<string>; revenue: number }
  >();

  for (const r of rows) {
    if (!r.menuItemId) continue;
    const prev = agg.get(r.menuItemId) || {
      qty: 0,
      orders: new Set<string>(),
      revenue: 0,
    };
    prev.qty += r.qty;
    prev.orders.add(r.orderId);
    prev.revenue += r.qty * r.unitPrice;
    agg.set(r.menuItemId, prev);
  }

  const ranked = Array.from(agg.entries())
    .map(([menuItemId, stat]) => ({
      menuItemId,
      totalOrderedQty: Math.round(stat.qty * 100) / 100,
      orderCount: stat.orders.size,
      revenue: Math.round(stat.revenue * 100) / 100,
    }))
    .filter((x) => x.totalOrderedQty > 0)
    .sort((a, b) => {
      if (b.totalOrderedQty !== a.totalOrderedQty) {
        return b.totalOrderedQty - a.totalOrderedQty;
      }
      if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
      return b.revenue - a.revenue;
    });

  const topCutoff =
    ranked.length === 0 ? 0 : Math.min(5, Math.max(1, Math.ceil(ranked.length * 0.3)));

  const result = new Map<string, BestSellerStats>();
  ranked.forEach((entry, idx) => {
    const rank = idx + 1;
    result.set(entry.menuItemId, {
      totalOrderedQty: entry.totalOrderedQty,
      orderCount: entry.orderCount,
      revenue: entry.revenue,
      bestSellerRank: rank,
      isBestSeller: rank <= topCutoff,
    });
  });

  return result;
}
