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

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`superadmin:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter valid Super Admin credentials." },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.identifier.trim();
    const identifier = rawIdentifier.includes("@")
      ? rawIdentifier.toLowerCase()
      : rawIdentifier;

    const idLimit = checkRateLimit(`superadmin:id:${identifier}`, 8, 15 * 60 * 1000);
    if (!idLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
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
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        passwordHash: true,
        systemRole: true,
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid Super Admin credentials." },
        { status: 401 }
      );
    }

    const isValid = await compare(parsed.data.password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Super Admin credentials." },
        { status: 401 }
      );
    }

    if (user.systemRole !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Access denied: Super Admin privileges are required for this portal." },
        { status: 403 }
      );
    }

    const rememberMe = body?.rememberMe !== false;
    const token = await createSession(
      {
        id: user.id,
        identifier: user.email || user.phone || "",
        name: user.name,
      },
      rememberMe
    );

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE_NAME, token, buildAuthCookieOptions(rememberMe));

    return NextResponse.json({
      success: true,
      redirectTo: "/admin",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify Super Admin access." },
      { status: 500 }
    );
  }
}
