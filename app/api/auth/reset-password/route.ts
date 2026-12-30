import { NextRequest, NextResponse } from "next/server";
import { hash, compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validators/auth";
import {
  checkRateLimit,
  clearOtpFailures,
  getClientIp,
  getOtpFailures,
  recordOtpFailure,
} from "@/lib/rate-limit";

const MAX_OTP_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`reset-pw:ip:${ip}`, 15, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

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

    if (getOtpFailures(identifier) >= MAX_OTP_ATTEMPTS) {
      await prisma.otpToken.updateMany({
        where: { identifier, verified: false },
        data: { verified: true },
      });
      return NextResponse.json(
        { error: "Too many invalid OTP attempts. Please request a new code." },
        { status: 429 }
      );
    }

    const tokenRecord = await prisma.otpToken.findFirst({
      where: {
        identifier,
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!tokenRecord) {
      return NextResponse.json(
        { error: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    const isValid = await compare(parsed.data.otp, tokenRecord.otpHash);
    if (!isValid) {
      const fails = recordOtpFailure(identifier);
      if (fails >= MAX_OTP_ATTEMPTS) {
        await prisma.otpToken.updateMany({
          where: { identifier, verified: false },
          data: { verified: true },
        });
        return NextResponse.json(
          { error: "Too many invalid OTP attempts. Please request a new code." },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: "Invalid OTP" }, { status: 400 });
    }

    const passwordHash = await hash(parsed.data.newPassword, 12);

    await prisma.$transaction([
      prisma.user.updateMany({
        where: {
          OR: [
            { email: { equals: identifier, mode: "insensitive" } },
            { phone: identifier },
          ],
        },
        data: { passwordHash },
      }),
      prisma.otpToken.updateMany({
        where: { identifier, verified: false },
        data: { verified: true },
      }),
    ]);

    clearOtpFailures(identifier);

    return NextResponse.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
