import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { decryptLicenseKey } from "@/lib/payment-fulfillment";
import { LicenseActivationForm } from "@/components/LicenseActivationForm";
import { CustomerSupportTickets } from "@/components/CustomerSupportTickets";
import { AccountProfile, AccountSecurity } from "@/components/AccountSettings";
import { Mt5Accounts } from "@/components/Mt5Accounts";

export const instant = false;

const labels=["Overview","Trading Accounts","My Products","Orders","Billing History","Wishlist","Profile","Security","Support","Notifications","Settings"];

export function generateStaticParams() {
  return labels.filter((label)=>label!=="Overview").map((label)=>({section:label.toLowerCase().replaceAll(" ","-")}));
}

export default async function DashboardSection({ params }: { params:Promise<{section:string}> }) {
  const {section}=await params;
  const title=section==="subscriptions"?"Orders":labels.find((label)=>label.toLowerCase().replaceAll(" ","-")===section) || "Dashboard";
  if (!process.env.DATABASE_URL) return <main className="inner-page"><AppHeader /><section className="dashboard-empty"><h1>Account services unavailable</h1><p>Database connection is not configured.</p></section></main>;
  const session=await getSession();
  if(!session?.userId)redirect(`/login?next=${encodeURIComponent(`/dashboard/${section}`)}`);
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{id:true,name:true,email:true,suspended:true,createdAt:true}});
  if(!user||user.suspended)redirect("/login");

  const [orders,licenses,wishlist,tickets,notifications,payments]=await Promise.all([
    prisma.order.findMany({
      where:{userId:user.id},
      include:{items:{include:{product:{select:{id:true,name:true}}}}},
      orderBy:{createdAt:"desc"},take:50,
    }),
    ["my-products","my-bots"].includes(section)?prisma.license.findMany({where:{userId:user.id},include:{product:{select:{id:true,name:true}},activations:{where:{deactivatedAt:null}}},orderBy:{createdAt:"desc"}}):Promise.resolve([]),
    section==="wishlist"?prisma.wishlist.findMany({where:{userId:user.id},include:{product:{select:{name:true,slug:true,price:true,salePrice:true}}},orderBy:{createdAt:"desc"}}):Promise.resolve([]),
    section==="support"?prisma.supportTicket.findMany({where:{userId:user.id},include:{messages:{orderBy:{createdAt:"asc"}}},orderBy:{updatedAt:"desc"}}):Promise.resolve([]),
    section==="notifications"?prisma.notification.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:100}):Promise.resolve([]),
    section==="billing-history"?prisma.payment.findMany({where:{order:{userId:user.id}},include:{order:{select:{number:true}}},orderBy:{createdAt:"desc"},take:50}):Promise.resolve([]),
  ]);
  const licensesWithKeys=["my-products","my-bots"].includes(section)?licenses.map((license)=>({...license,key:decryptLicenseKey(license.keyEncrypted)})):[];
  return <main className="inner-page"><AppHeader /><div className="dashboard-layout"><aside className="dashboard-sidebar"><b>Customer Area</b>{labels.map((label)=><Link className={label===title?"active":""} href={label==="Overview"?"/dashboard":`/dashboard/${label.toLowerCase().replaceAll(" ","-")}`} key={label}>{label}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>CUSTOMER DASHBOARD</span><h1>{title}</h1></div></div>
    {["orders","subscriptions","billing-history"].includes(section)&&<section className="dashboard-empty"><h2>{title}</h2>{["orders","subscriptions"].includes(section)?(orders.length?orders.map((order)=><div className="data-row" key={order.id}><b>#{order.number}</b><span>{order.items.map((item)=>`${item.product.name} × ${item.quantity}`).join(", ")}</span><strong>${(order.totalAmount/100).toFixed(2)}</strong><em>{order.status}</em></div>):<p>No orders yet.</p>):(payments.length?payments.map((payment)=><div className="data-row" key={payment.id}><b>#{payment.order.number}</b><span>{payment.provider}</span><strong>${(payment.amount/100).toFixed(2)}</strong><em>{payment.status}</em></div>):<p>No payments found.</p>)}</section>}
    {section==="trading-accounts"&&<Mt5Accounts />}
    {(section==="my-products"||section==="my-bots")&&<section className="dashboard-empty"><h2>My Products</h2>{licensesWithKeys.length?licensesWithKeys.map((license)=><article key={license.id}><h3>{license.product.name} · {license.status}</h3><p>License status: {license.status}</p><p>License key: <code>{license.key ?? "Unavailable"}</code></p><p>Active accounts: {license.activations.length} / {license.activationLimit}</p><p><Link href={`/api/downloads/${encodeURIComponent(license.product.id)}`}>Download product files</Link></p>{license.status==="PENDING"&&<LicenseActivationForm licenseId={license.id}/>}</article>):<p>Licenses are issued after verified payment.</p>}</section>}
    {section==="wishlist"&&<section className="dashboard-empty"><h2>Wishlist</h2>{wishlist.length?wishlist.map((item)=><p key={item.id}><Link href={`/products/${item.product.slug}`}>{item.product.name}</Link> · ${((item.product.salePrice??item.product.price)/100).toFixed(2)}</p>):<p>No saved products.</p>}</section>}
    {section==="support"&&<CustomerSupportTickets currentUserId={user.id} tickets={tickets.map((ticket)=>({
      id:ticket.id,
      subject:ticket.subject,
      message:ticket.message,
      status:ticket.status,
      messages:ticket.messages.map((message)=>({
        id:message.id,
        senderId:message.senderId,
        content:message.content,
        createdAt:message.createdAt.toISOString(),
      })),
    }))}/>}
    {section==="notifications"&&<section className="dashboard-empty"><h2>Notifications</h2>{notifications.length?notifications.map((item)=><article key={item.id}><h3>{item.title}{item.read?"":" · New"}</h3><p>{item.body}</p><small>{item.createdAt.toLocaleString()}</small></article>):<p>No notifications.</p>}</section>}
    {section==="profile"&&<AccountProfile />}
    {section==="settings"&&<section className="dashboard-empty"><h2>Account settings</h2><p>Name: {user.name}</p><p>Email: {user.email}</p><p>Member since: {user.createdAt.toLocaleDateString()}</p></section>}
    {section==="security"&&<AccountSecurity />}
    {!["orders","subscriptions","billing-history","trading-accounts","my-products","my-bots","wishlist","support","notifications","profile","settings","security"].includes(section)&&<section className="dashboard-empty"><h2>{title}</h2><p>This account section is not available.</p></section>}
  </section></div></main>;
}
