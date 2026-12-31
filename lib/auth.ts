import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const AUTH_COOKIE_NAME = "invoicedotcom_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  const isPlaceholder =
    !secret ||
    secret.length < 32 ||
    secret.includes("replace_with") ||
    secret.includes("dev_jwt_secret");

  if (isPlaceholder) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "CRITICAL SECURITY ERROR: JWT_SECRET environment variable must be set to a strong random string (at least 32 characters)."
      );
    }
    throw new Error(
      "JWT_SECRET is missing or uses a placeholder value. Set a strong secret (32+ chars) in .env."
    );
  }

  return new TextEncoder().encode(secret);
}

export function buildAuthCookieOptions(rememberMe = true) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  };
}

export interface SessionPayload {
  userId: string;
  identifier: string;
  name: string;
}

export async function createSession(
  user: {
    id: string;
    identifier: string;
    name: string;
  },
  rememberMe = true
): Promise<string> {
  const token = await new SignJWT({
    userId: user.id,
    identifier: user.identifier,
    name: user.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "7d" : "12h")
    .sign(getJwtSecret());

  return token;
}

export async function verifySession(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      businessProfiles: {
        include: {
          paymentMethods: true,
        },
        orderBy: { createdAt: "asc" },
      },
      businessMembers: {
        where: { status: "ACTIVE" },
        include: {
          businessProfile: {
            include: {
              paymentMethods: true,
            },
          },
          branch: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return user;
}

export async function getActiveBusinessContext() {
  const user = await getCurrentUser();
  if (!user) return null;

  const ownedProfile = user.businessProfiles[0] ?? null;
  const activeMember = user.businessMembers[0] ?? null;
  const activeProfileId = ownedProfile?.id ?? activeMember?.businessProfileId ?? null;

  if (!activeProfileId) return null;

  const businessProfileIds = new Set<string>([
    ...user.businessProfiles.map((p) => p.id),
    ...user.businessMembers.map((m) => m.businessProfileId),
  ]);

  return {
    user,
    activeProfileId,
    businessProfileIds: Array.from(businessProfileIds),
    activeMember,
    ownedProfile,
    activeRole: ownedProfile?.id === activeProfileId ? "OWNER" : (activeMember?.role ?? "STAFF"),
  };
}

export function hasActiveRole(
  ctx: { activeRole: string },
  allowedRoles: string[]
): boolean {
  return allowedRoles.includes(ctx.activeRole);
}

export async function requireRole(
  userId: string,
  businessProfileId: string,
  allowedRoles: string[]
) {
  const member = await prisma.businessMember.findUnique({
    where: {
      userId_businessProfileId: {
        userId,
        businessProfileId,
      },
    },
  });

  if (!member) return false;
  if (!allowedRoles.includes(member.role)) return false;
  if (member.status !== "ACTIVE") return false;

  return true;
}
