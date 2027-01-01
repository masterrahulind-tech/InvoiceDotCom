import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validators/auth";
import {
  createSession,
  AUTH_COOKIE_NAME,
  buildAuthCookieOptions,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`signup:ip:${ip}`, 10, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.identifier.trim();
    const isEmail = rawIdentifier.includes("@");
    const identifier = isEmail ? rawIdentifier.toLowerCase() : rawIdentifier;
    const name = parsed.data.name.trim();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: identifier, mode: "insensitive" } },
          { phone: identifier },
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error: "This email or mobile is already registered. Redirecting you to Login...",
          alreadyRegistered: true,
          redirectTo: "/login",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hash(parsed.data.password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email: isEmail ? identifier : null,
        phone: !isEmail ? identifier : null,
        passwordHash,
      },
    });

    const sessionToken = await createSession({
      id: user.id,
      identifier,
      name: user.name,
    });

    const cookieStore = await cookies();
    cookieStore.set({
      name: AUTH_COOKIE_NAME,
      value: sessionToken,
      ...buildAuthCookieOptions(true),
    });

    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name },
    });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
