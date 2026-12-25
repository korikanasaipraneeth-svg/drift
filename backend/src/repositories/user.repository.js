import { prisma } from "@backend/lib/prisma";

export async function findUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
}

export async function findUserById(id) {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function createUser(user) {
  return prisma.user.create({
    data: {
      id: user.id,
      email: user.email.toLowerCase().trim(),
      passwordHash: user.passwordHash,
      name: user.name,
      role: user.role || "customer",
      isActive: user.isActive !== undefined ? user.isActive : true,
    },
  });
}
