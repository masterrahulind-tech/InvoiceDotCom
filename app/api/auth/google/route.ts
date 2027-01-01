import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

function getRequestOrigin(request: NextRequest): string {
  const fwdHost = request.headers.get("x-forwarded-host");
  const fwdProto = request.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return request.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith("https://");
  const redirectParam = request.nextUrl.searchParams.get("redirect") || "/dashboard";
  const oauthMode = request.nextUrl.searchParams.get("mode") === "signup" ? "signup" : "login";
  const safeRedirect =
    redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : "/dashboard";

  if (!clientId || !clientSecret) {
    const loginUrl = new URL(safeRedirect === "/admin" ? "/super-admin" : "/login", origin);
    loginUrl.searchParams.set("error", "google_not_configured");
    return NextResponse.redirect(loginUrl);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = `${origin.replace(/\/$/, "")}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("access_type", "online");

  const response = NextResponse.redirect(authUrl);

  response.cookies.set({
    name: "google_oauth_state",
    value: state,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 60 * 10, // 10 minutes
  });

  response.cookies.set({
    name: "google_oauth_redirect",
    value: safeRedirect,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 60 * 10,
  });

  response.cookies.set({
    name: "google_oauth_mode",
    value: oauthMode,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 60 * 10,
  });

  return response;
}
