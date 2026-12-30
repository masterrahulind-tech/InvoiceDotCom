// Lightweight in-memory rate limiter and OTP attempt tracker.
// Note: For multi-instance / serverless deployments (e.g. Vercel with high scale),
// back this with Upstash Redis or a database table for globally shared state.

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateLimitEntry>();
const otpAttempts = new Map<string, { fails: number; resetAt: number }>();

function cleanupExpired(now: number) {
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  if (otpAttempts.size > 5000) {
    for (const [k, v] of otpAttempts) {
      if (v.resetAt <= now) otpAttempts.delete(k);
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  cleanupExpired(now);

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function recordOtpFailure(identifier: string, windowMs = 5 * 60 * 1000): number {
  const now = Date.now();
  const key = identifier.toLowerCase();
  const existing = otpAttempts.get(key);
  if (!existing || existing.resetAt <= now) {
    otpAttempts.set(key, { fails: 1, resetAt: now + windowMs });
    return 1;
  }
  existing.fails += 1;
  return existing.fails;
}

export function getOtpFailures(identifier: string): number {
  const now = Date.now();
  const key = identifier.toLowerCase();
  const existing = otpAttempts.get(key);
  if (!existing || existing.resetAt <= now) return 0;
  return existing.fails;
}

export function clearOtpFailures(identifier: string): void {
  otpAttempts.delete(identifier.toLowerCase());
}
