import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSession, AUTH_COOKIE_NAME } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const loginErrorUrl = (code: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", code);
    return NextResponse.redirect(url);
  };

  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const errorParam = request.nextUrl.searchParams.get("error");

    if (errorParam) {
      return loginErrorUrl("google_cancelled");
    }

    const cookieStore = await cookies();
    const storedState = cookieStore.get("google_oauth_state")?.value;
    const redirectTarget = cookieStore.get("google_oauth_redirect")?.value || "/dashboard";

    // Clear temporary OAuth cookies
    cookieStore.delete("google_oauth_state");
    cookieStore.delete("google_oauth_redirect");

    if (!code || !state || !storedState || state !== storedState) {
      return loginErrorUrl("google_state_mismatch");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return loginErrorUrl("google_not_configured");
    }

    const redirectUri = `${origin.replace(/\/$/, "")}/api/auth/google/callback`;

    // Exchange authorization code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      console.error("Google token exchange failed:", await tokenRes.text());
      return loginErrorUrl("google_failed");
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token as string | undefined;
    if (!accessToken) {
      return loginErrorUrl("google_failed");
    }

    // Fetch Google profile
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      return loginErrorUrl("google_failed");
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return loginErrorUrl("google_unverified_email");
    }

    const normalizedEmail = profile.email.toLowerCase();

    // Find existing user (case-insensitive email match)
    let user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: "insensitive",
        },
      },
      include: {
        businessProfiles: { select: { id: true }, take: 1 },
      },
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: profile.name?.trim() || normalizedEmail.split("@")[0],
        },
        include: {
          businessProfiles: { select: { id: true }, take: 1 },
        },
      });
    }

    const sessionToken = await createSession({
      id: user.id,
      identifier: user.email || normalizedEmail,
      name: user.name,
    });

    cookieStore.set({
      name: AUTH_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    const destination =
      isNewUser || user.businessProfiles.length === 0
        ? "/onboarding"
        : redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
        ? redirectTarget
        : "/dashboard";

    return NextResponse.redirect(new URL(destination, origin));
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return loginErrorUrl("google_failed");
  }
}
