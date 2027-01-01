import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE_NAME = "invoicedotcom_session";

function getJwtSecret(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (
    !secret ||
    secret.length < 32 ||
    secret.includes("replace_with") ||
    secret.includes("dev_jwt_secret")
  ) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

// Routes that require authentication
const protectedPaths = [
  "/dashboard",
  "/inventory",
  "/invoices",
  "/parties",
  "/clients",
  "/expenses",
  "/settings",
  "/reports",
  "/admin",
  "/commissions",
  "/properties",
  "/transactions",
  "/onboarding",
  "/print",
  "/restaurant",
];

// Routes that should redirect to dashboard if already authenticated
const authPaths = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const secret = getJwtSecret();

  let isAuthenticated = false;
  if (token && secret) {
    try {
      await jwtVerify(token, secret);
      isAuthenticated = true;
    } catch {
      // Invalid or expired token — treat as unauthenticated
    }
  }

  const isProtectedRoute = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(path + "/")
  );

  const isAuthRoute = authPaths.some(
    (path) => pathname === path || pathname.startsWith(path + "/")
  );

  if (isProtectedRoute && !isAuthenticated) {
    const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
    const loginUrl = new URL(isAdminRoute ? "/super-admin" : "/login", request.url);
    if (!isAdminRoute) {
      loginUrl.searchParams.set("redirect", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|templates).*)",
  ],
};
