import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getPrivateStorage } from "@/lib/storage";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key: segments } = await context.params;
  const key = segments.join("/");
  if (!key.startsWith("product-images/") || !/^product-images\/[a-f0-9-]+\.(jpg|png|webp)$/.test(key)) {
    return Response.json({ error: "Image not found" }, { status: 404 });
  }

  let storage: ReturnType<typeof getPrivateStorage>;
  try {
    storage = getPrivateStorage();
  } catch {
    return Response.json({ error: "Private image storage is not configured" }, { status: 503 });
  }
  try {
    const result = await storage.client.send(new GetObjectCommand({ Bucket: storage.bucket, Key: key }));
    if (!result.Body) return Response.json({ error: "Image not found" }, { status: 404 });
    const extension = key.split(".").pop() ?? "";
    return new Response(result.Body.transformToWebStream(), {
      headers: {
        "Content-Type": contentTypes[extension],
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Image not found" }, { status: 404 });
  } finally {
    await storage.client.destroy();
  }
}
