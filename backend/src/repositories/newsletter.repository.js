import { prisma } from "@backend/lib/prisma";

export async function findSubscriberByEmail(email) {
  return prisma.newsletterSubscriber.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
}

export async function addSubscriber(entry) {
  return prisma.newsletterSubscriber.create({
    data: {
      email: entry.email.toLowerCase().trim(),
    },
  });
}
