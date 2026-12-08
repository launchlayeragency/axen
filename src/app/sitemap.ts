import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const routes = ["","/products","/about","/contact","/faq","/help","/documentation","/updates","/blog","/terms","/privacy","/refund-policy","/license-agreement","/risk-disclosure","/cookies"];
  const slugs = process.env.DATABASE_URL
    ? (await prisma.product.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } })).map((product)=>({ slug:product.slug, lastModified:product.updatedAt }))
    : products.map((product)=>({ slug:product.slug, lastModified:new Date() }));
  return [
    ...routes.map((route)=>({url:`${base}${route}`,lastModified:new Date(),changeFrequency:route==="" ? "daily" as const : "weekly" as const,priority:route===""?1:.7})),
    ...slugs.map((product)=>({url:`${base}/products/${product.slug}`,lastModified:product.lastModified,changeFrequency:"weekly" as const,priority:.8})),
  ];
}
