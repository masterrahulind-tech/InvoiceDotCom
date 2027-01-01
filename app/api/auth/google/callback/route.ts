import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, AUTH_COOKIE_NAME, buildAuthCookieOptions } from "@/lib/auth";
import { recordTelemetry } from "@/lib/telemetry";

function getRequestOrigin(request: NextRequest): string {
  const fwdHost = request.headers.get("x-forwarded-host");
  const fwdProto = request.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return request.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const redirectTarget = request.cookies.get("google_oauth_redirect")?.value || "/dashboard";
  const isSuperAdminPortal = redirectTarget === "/admin";

  const loginErrorUrl = (code: string) => {
    const url = new URL(isSuperAdminPortal ? "/super-admin" : "/login", origin);
    url.searchParams.set("error", code);
    const res = NextResponse.redirect(url);
    res.cookies.delete("google_oauth_state");
    res.cookies.delete("google_oauth_redirect");
    return res;
  };

  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const errorParam = request.nextUrl.searchParams.get("error");

    if (errorParam) {
      return loginErrorUrl("google_cancelled");
    }

    const storedState = request.cookies.get("google_oauth_state")?.value;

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

    const oauthMode = request.cookies.get("google_oauth_mode")?.value || "login";

    let isNewUser = false;
    if (!user) {
      if (isSuperAdminPortal) {
        return loginErrorUrl("super_admin_required");
      }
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
    } else if (oauthMode === "signup" && !isSuperAdminPortal) {
      const loginRedirect = new URL("/login", origin);
      loginRedirect.searchParams.set("identifier", normalizedEmail);
      loginRedirect.searchParams.set("notice", "already_registered");
      const res = NextResponse.redirect(loginRedirect);
      res.cookies.delete("google_oauth_state");
      res.cookies.delete("google_oauth_redirect");
      res.cookies.delete("google_oauth_mode");
      return res;
    }

    if (isSuperAdminPortal && user.systemRole !== "SUPER_ADMIN") {
      return loginErrorUrl("super_admin_required");
    }

    const sessionToken = await createSession({
      id: user.id,
      identifier: user.email || normalizedEmail,
      name: user.name,
    });

    const safeTarget =
      redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
        ? redirectTarget
        : "/dashboard";

    const destination = isSuperAdminPortal
      ? "/admin"
      : (isNewUser || user.businessProfiles.length === 0) &&
        !safeTarget.startsWith("/restro-pos/register") &&
        !safeTarget.startsWith("/register/")
      ? "/onboarding"
      : safeTarget;

    const response = NextResponse.redirect(new URL(destination, origin));
    await recordTelemetry({
      userId: user.id,
      businessProfileId: user.businessProfiles[0]?.id || null,
      eventType: isNewUser ? "SIGNUP" : "LOGIN",
      request,
      metadata: { method: "google" },
    });
    response.cookies.delete("google_oauth_state");
    response.cookies.delete("google_oauth_redirect");
    response.cookies.delete("google_oauth_mode");
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: sessionToken,
      ...buildAuthCookieOptions(true),
      secure: origin.startsWith("https://"),
    });

    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return loginErrorUrl("google_failed");
  }
}
