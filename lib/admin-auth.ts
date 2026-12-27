import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      systemRole: true,
    },
  });

  if (!user || user.systemRole !== "SUPER_ADMIN") {
    return null;
  }

  return user;
}
