import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const schema = z.object({ reviewId: z.string().min(1).max(64), moderated: z.boolean() });

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const reviews = await prisma.review.findMany({
    include: { user: { select: { name: true, email: true } }, product: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return Response.json({ reviews });
}

export async function PATCH(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid review moderation request" }, { status: 400 });
  const updated = await prisma.review.updateMany({
    where: { id: parsed.data.reviewId, ...(parsed.data.moderated ? { verified: true } : {}) },
    data: { moderated: parsed.data.moderated },
  });
  if (!updated.count) return Response.json({ error: "Verified review not found" }, { status: 404 });
  const review = await prisma.review.findUniqueOrThrow({ where: { id: parsed.data.reviewId } });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: parsed.data.moderated ? "REVIEW_APPROVED" : "REVIEW_HIDDEN", entity: "Review", entityId: review.id },
  });
  return Response.json({ review });
}
