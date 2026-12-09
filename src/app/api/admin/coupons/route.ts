import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/),
  percentOff: z.number().int().min(1).max(99).nullable().default(null),
  amountOff: z.number().int().positive().nullable().default(null),
  expiresAt: z.iso.datetime().nullable().default(null),
}).refine((value) => Boolean(value.percentOff) !== Boolean(value.amountOff), {
  message: "Set exactly one of percentOff or amountOff",
});

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return Response.json({ coupons });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid coupon details", details: parsed.error.flatten() }, { status: 400 });

  try {
    const coupon = await prisma.coupon.create({
      data: {
        ...parsed.data,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      },
    });
    await prisma.auditLog.create({
      data: { actorId: access.user.id, action: "COUPON_CREATED", entity: "Coupon", entityId: coupon.id },
    });
    return Response.json({ coupon }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "A coupon with this code already exists" }, { status: 409 });
    }
    throw error;
  }
}
