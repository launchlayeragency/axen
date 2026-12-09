import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { getPrivateStorage } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ productId: string }> }) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const { productId } = await context.params;

  const entitlement = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { userId: access.user.id, status: "PAID" },
    },
    include: {
      product: {
        select: {
          name: true,
          downloadLimit: true,
          files: { take: 1, select: { objectKey: true, fileName: true, mimeType: true } },
          versions: { orderBy: { createdAt: "desc" }, take: 1, select: { objectKey: true } },
        },
      },
    },
  });
  if (!entitlement) return Response.json({ error: "A paid purchase is required to download this product" }, { status: 403 });

  const productFile = entitlement.product.versions[0]
    ? {
      objectKey: entitlement.product.versions[0].objectKey,
      fileName: `${entitlement.product.name}-latest.${entitlement.product.versions[0].objectKey.split(".").pop()}`,
      mimeType: "application/octet-stream",
    }
    : entitlement.product.files[0];
  if (!productFile) return Response.json({ error: "No downloadable file is available" }, { status: 404 });

  let storage: ReturnType<typeof getPrivateStorage>;
  try {
    storage = getPrivateStorage();
  } catch {
    return Response.json({ error: "Private file storage is not configured" }, { status: 503 });
  }

  try {
    const result = await storage.client.send(new GetObjectCommand({
      Bucket: storage.bucket,
      Key: productFile.objectKey,
    }));
    if (!result.Body) return Response.json({ error: "Product file not found" }, { status: 404 });

    const logResult = await prisma.$transaction(async (transaction) => {
      const count = await transaction.downloadLog.count({ where: { userId: access.user.id, productId } });
      if (count >= entitlement.product.downloadLimit) return false;
      await transaction.downloadLog.create({
        data: { userId: access.user.id, productId, fileName: productFile.fileName },
      });
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!logResult) return Response.json({ error: "Download limit reached for this product" }, { status: 429 });

    const filename = productFile.fileName.replace(/["\r\n]/g, "");
    return new Response(result.Body.transformToWebStream(), {
      headers: {
        "Content-Type": productFile.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Authorized product download failed", error);
    return Response.json({ error: "Unable to deliver this download" }, { status: 502 });
  } finally {
    await storage.client.destroy();
  }
}
