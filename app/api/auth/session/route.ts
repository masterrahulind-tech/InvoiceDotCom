import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { systemRole: true },
  });

  return NextResponse.json({
    authenticated: true,
    user: {
      ...session,
      systemRole: dbUser?.systemRole ?? "USER",
    },
  });
}
