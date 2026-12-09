import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ email: z.email().trim().toLowerCase() });

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid email address" }, { status: 400 });

  await prisma.newsletterSubscription.upsert({
    where: { email: parsed.data.email },
    create: { email: parsed.data.email },
    update: { active: true, subscribedAt: new Date(), unsubscribedAt: null },
  });
  return Response.json({ subscribed: true }, { status: 201 });
}
