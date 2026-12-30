import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { hash } from "bcryptjs";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { otpSendSchema } from "@/lib/validators/auth";
import { checkRateLimit, clearOtpFailures, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`otp-send:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = otpSendSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.identifier.trim();
    const isEmail = rawIdentifier.includes("@");
    const identifier = isEmail ? rawIdentifier.toLowerCase() : rawIdentifier;

    const idLimit = checkRateLimit(`otp-send:id:${identifier}`, 3, 10 * 60 * 1000);
    if (!idLimit.allowed) {
      return NextResponse.json(
        { error: "Please wait before requesting another code." },
        { status: 429, headers: { "Retry-After": String(idLimit.retryAfterSec) } }
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY || process.env.EMAIL_PROVIDER_API_KEY;
    if (process.env.NODE_ENV === "production" && (!resendApiKey || !isEmail)) {
      return NextResponse.json(
        { error: "OTP delivery service is not configured for this channel." },
        { status: 503 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: identifier, mode: "insensitive" } },
          { phone: identifier },
        ],
      },
    });

    // Always return generic success message to prevent account enumeration
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If an account exists for this address, a reset code has been sent.",
      });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpHash = await hash(otp, 10);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.otpToken.updateMany({
      where: { identifier, verified: false },
      data: { verified: true },
    });

    await prisma.otpToken.create({
      data: {
        identifier,
        otpHash,
        expiresAt,
      },
    });

    clearOtpFailures(identifier);

    if (resendApiKey && isEmail) {
      const resend = new Resend(resendApiKey);
      const fromAddress = process.env.EMAIL_FROM || "InvoiceDotCom <onboarding@resend.dev>";

      try {
        await resend.emails.send({
          from: fromAddress,
          to: identifier,
          subject: "Your Password Reset OTP",
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e8ecf1; border-radius: 12px;">
              <h2 style="color: #1f2029; margin-top: 0;">Password Reset Request</h2>
              <p style="color: #6c757d; font-size: 15px;">Use the One-Time Password (OTP) below to reset your password.</p>
              <div style="background: #f4f7fa; padding: 15px; border-radius: 8px; text-align: center; margin: 25px 0;">
                <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #6730e3;">${otp}</span>
              </div>
              <p style="color: #6c757d; font-size: 14px;">This code expires in 5 minutes. If you did not request this, you can safely ignore this email.</p>
            </div>
          `,
        });
      } catch (err) {
        console.error("Failed to send OTP email via Resend:", err);
      }
    } else if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV ONLY] Password reset OTP generated for ${identifier}: ${otp}`);
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists for this address, a reset code has been sent.",
    });
  } catch (error) {
    console.error("OTP send error:", error);
    return NextResponse.json(
      { error: "Failed to send OTP" },
      { status: 500 }
    );
  }
}
