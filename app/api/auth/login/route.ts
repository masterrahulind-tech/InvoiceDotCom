import { NextRequest, NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators/auth";
import {
  createSession,
  AUTH_COOKIE_NAME,
  buildAuthCookieOptions,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordTelemetry } from "@/lib/telemetry";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.identifier.trim();
    const identifier = rawIdentifier.includes("@")
      ? rawIdentifier.toLowerCase()
      : rawIdentifier;
    const rememberMe = body?.rememberMe !== false;

    const idLimit = checkRateLimit(`login:id:${identifier}`, 10, 15 * 60 * 1000);
    if (!idLimit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(idLimit.retryAfterSec) } }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: identifier, mode: "insensitive" } },
          { phone: identifier },
        ],
      },
      include: {
        businessProfiles: { select: { id: true }, take: 1 },
        businessMembers: { where: { status: "ACTIVE" }, select: { id: true }, take: 1 },
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const isValid = await compare(parsed.data.password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const sessionToken = await createSession(
      {
        id: user.id,
        identifier: user.email || identifier,
        name: user.name,
      },
      rememberMe
    );

    const cookieStore = await cookies();
    cookieStore.set({
      name: AUTH_COOKIE_NAME,
      value: sessionToken,
      ...buildAuthCookieOptions(rememberMe),
    });

    const needsOnboarding =
      user.businessProfiles.length === 0 && user.businessMembers.length === 0;

    await recordTelemetry({
      userId: user.id,
      businessProfileId: user.businessProfiles[0]?.id || null,
      eventType: "LOGIN",
      request,
      metadata: { method: "credentials" },
    });

    return NextResponse.json({
      success: true,
      needsOnboarding,
      user: { id: user.id, name: user.name },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Failed to login" },
      { status: 500 }
    );
  }
}
