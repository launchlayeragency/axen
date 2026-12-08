import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrivateStorage } from "@/lib/storage";

const maxSize = 5 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 }],
  ["image/webp", { extension: "webp", signature: (bytes: Uint8Array) => bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 }],
]);

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return Response.json({ error: "Choose an image to upload" }, { status: 400 });
  if (file.size === 0 || file.size > maxSize) return Response.json({ error: "Images must be smaller than 5 MB" }, { status: 400 });
  const imageType = allowedTypes.get(file.type);
  if (!imageType) return Response.json({ error: "Only JPEG, PNG and WebP images are supported" }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!imageType.signature(bytes)) return Response.json({ error: "The image file could not be verified" }, { status: 400 });

  let storage: ReturnType<typeof getPrivateStorage>;
  try {
    storage = getPrivateStorage();
  } catch {
    return Response.json({ error: "Private image storage is not configured" }, { status: 503 });
  }
  const key = `product-images/${randomUUID()}.${imageType.extension}`;
  await storage.client.send(new PutObjectCommand({
    Bucket: storage.bucket,
    Key: key,
    Body: bytes,
    ContentType: file.type,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  await storage.client.destroy();
  return Response.json({ url: `/api/media/${key}` }, { status: 201 });
}
