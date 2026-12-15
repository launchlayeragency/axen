import { randomUUID } from "node:crypto";
import { basename, extname } from "node:path";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrivateStorage } from "@/lib/storage";
import { getPublishBlockReason } from "@/lib/product-publishing";

const maxSize = 4 * 1024 * 1024;
const allowedExtensions = new Set([".zip", ".ex4", ".ex5", ".mq4", ".mq5", ".pine", ".pdf"]);
const deleteSchema = z.object({
  fileId: z.string().min(1).max(64).optional(),
  versionId: z.string().min(1).max(64).optional(),
}).refine((value) => Boolean(value.fileId) !== Boolean(value.versionId));

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: { files: true, versions: { orderBy: { createdAt: "desc" } } },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });
  return Response.json(product);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a product file" }, { status: 400 });
  if (file.size === 0 || file.size > maxSize) return Response.json({ error: "Product files must be smaller than 4 MB" }, { status: 400 });
  const fileName = basename(file.name).replace(/[\\/:*?"<>|\r\n]/g, "-").slice(0, 180);
  const extension = extname(fileName).toLowerCase();
  if (!fileName || !allowedExtensions.has(extension)) {
    return Response.json({ error: "Supported files are ZIP, EX4, EX5, MQ4, MQ5, Pine and PDF" }, { status: 400 });
  }

  const version = form?.get("version") ?? null;
  const releaseNote = form?.get("releaseNote") ?? null;
  if ((version !== null && typeof version !== "string") || (releaseNote !== null && typeof releaseNote !== "string")) {
    return Response.json({ error: "Version details must be text" }, { status: 400 });
  }
  const hasVersionMetadata = Boolean(version?.trim() || releaseNote?.trim());
  const versionMetadata = hasVersionMetadata
    ? z.object({
      version: z.string().trim().min(1).max(40),
      releaseNote: z.string().trim().min(1).max(2000),
    }).safeParse({ version, releaseNote })
    : null;
  if (versionMetadata && !versionMetadata.success) {
    return Response.json({ error: "Version and release notes must both be provided" }, { status: 400 });
  }
  const validatedVersion = versionMetadata?.success ? versionMetadata.data : null;

  let storage: ReturnType<typeof getPrivateStorage>;
  try {
    storage = getPrivateStorage();
  } catch {
    return Response.json({ error: "Private file storage is not configured" }, { status: 503 });
  }
  const objectKey = `product-files/${id}/${randomUUID()}${extension}`;
  try {
    await storage.client.send(new PutObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
      Body: new Uint8Array(await file.arrayBuffer()),
      ContentType: "application/octet-stream",
      ContentDisposition: "attachment",
      ServerSideEncryption: "AES256",
    }));

    try {
      if (validatedVersion) {
        const created = await prisma.productVersion.create({
          data: { productId: id, version: validatedVersion.version, releaseNote: validatedVersion.releaseNote, objectKey },
        });
        return Response.json({ version: created }, { status: 201 });
      }
      const created = await prisma.productFile.create({
        data: { productId: id, objectKey, fileName, sizeBytes: file.size, mimeType: "application/octet-stream" },
      });
      await prisma.auditLog.create({
        data: { actorId: access.user.id, action: "PRODUCT_FILE_UPLOADED", entity: "ProductFile", entityId: created.id },
      });
      return Response.json({ file: created }, { status: 201 });
    } catch (error) {
      try {
        await storage.client.send(new DeleteObjectCommand({ Bucket: storage.bucket, Key: objectKey }));
      } catch (cleanupError) {
        console.error("Failed to remove product file after database write failure", cleanupError);
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return Response.json({ error: "That product version already exists" }, { status: 409 });
      }
      throw error;
    }
  } finally {
    await storage.client.destroy();
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: { published: true, _count: { select: { files: true, versions: true } } },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });

  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Specify one product file or version" }, { status: 400 });

  const file = parsed.data.fileId
    ? await prisma.productFile.findFirst({ where: { id: parsed.data.fileId, productId: id } })
    : null;
  const version = parsed.data.versionId
    ? await prisma.productVersion.findFirst({ where: { id: parsed.data.versionId, productId: id } })
    : null;
  const objectKey = file?.objectKey ?? version?.objectKey;
  if (!objectKey) return Response.json({ error: "Product file not found" }, { status: 404 });
  if (getPublishBlockReason(product.published, product._count.files + product._count.versions - 1)) {
    return Response.json({ error: "Unpublish this product before deleting its last downloadable file" }, { status: 409 });
  }

  let storage: ReturnType<typeof getPrivateStorage>;
  try {
    storage = getPrivateStorage();
  } catch {
    return Response.json({ error: "Private file storage is not configured" }, { status: 503 });
  }
  try {
    await storage.client.send(new DeleteObjectCommand({ Bucket: storage.bucket, Key: objectKey }));
  } finally {
    await storage.client.destroy();
  }
  if (file) await prisma.productFile.delete({ where: { id: file.id } });
  if (version) await prisma.productVersion.delete({ where: { id: version.id } });
  await prisma.auditLog.create({
    data: {
      actorId: access.user.id,
      action: "PRODUCT_FILE_DELETED",
      entity: file ? "ProductFile" : "ProductVersion",
      entityId: file?.id ?? version?.id,
    },
  });
  return Response.json({ deleted: true });
}
