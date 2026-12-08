import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AdminProducts } from "@/components/AdminProducts";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdminProductsPage() {
  return <main className="inner-page"><AppHeader /><Suspense fallback={<section className="dashboard-empty admin-config-message">Loading secure admin tools…</section>}><AdminProductsContent /></Suspense></main>;
}

async function AdminProductsContent() {
  if (!process.env.DATABASE_URL) {
    return <section className="dashboard-empty admin-config-message"><h1>Admin setup required</h1><p>Configure PostgreSQL, apply the database migrations, and promote your admin account to manage products.</p><Link href="/admin">Back to admin</Link></section>;
  }
  const session = await getSession();
  if (!session?.userId) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true, suspended: true } });
  if (!user || user.suspended || !["PRODUCT_MANAGER", "ADMIN", "SUPER_ADMIN"].includes(user.role)) redirect("/");

  return <AdminProducts />;
}
