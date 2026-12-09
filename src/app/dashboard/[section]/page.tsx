import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { decryptLicenseKey } from "@/lib/payment-fulfillment";
import { LicenseActivationForm } from "@/components/LicenseActivationForm";
import { CustomerSupportTickets } from "@/components/CustomerSupportTickets";

export const instant = false;

const labels=["Overview","My Purchases","Downloads","My Licenses","Orders","Payment History","Wishlist","Profile","Security","Support","Notifications","Settings"];

export function generateStaticParams() {
  return labels.filter((label)=>label!=="Overview").map((label)=>({section:label.toLowerCase().replaceAll(" ","-")}));
}

export default async function DashboardSection({ params }: { params:Promise<{section:string}> }) {
  const {section}=await params;
  const title=labels.find((label)=>label.toLowerCase().replaceAll(" ","-")===section) || "Dashboard";
  if (!process.env.DATABASE_URL) return <main className="inner-page"><AppHeader /><section className="dashboard-empty"><h1>Account services unavailable</h1><p>Database connection is not configured.</p></section></main>;
  const session=await getSession();
  if(!session?.userId)redirect(`/login?next=${encodeURIComponent(`/dashboard/${section}`)}`);
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{id:true,name:true,email:true,suspended:true,createdAt:true}});
  if(!user||user.suspended)redirect("/login");

  const [orders,licenses,wishlist,tickets,notifications,payments,downloads]=await Promise.all([
    prisma.order.findMany({
      where:{userId:user.id},
      include:{items:{include:{product:{select:{id:true,name:true}}}}},
      orderBy:{createdAt:"desc"},take:50,
    }),
    section==="my-licenses"?prisma.license.findMany({where:{userId:user.id},include:{product:{select:{name:true}},activations:{where:{deactivatedAt:null}}},orderBy:{createdAt:"desc"}}):Promise.resolve([]),
    section==="wishlist"?prisma.wishlist.findMany({where:{userId:user.id},include:{product:{select:{name:true,slug:true,price:true,salePrice:true}}},orderBy:{createdAt:"desc"}}):Promise.resolve([]),
    section==="support"?prisma.supportTicket.findMany({where:{userId:user.id},include:{messages:{orderBy:{createdAt:"asc"}}},orderBy:{updatedAt:"desc"}}):Promise.resolve([]),
    section==="notifications"?prisma.notification.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:100}):Promise.resolve([]),
    section==="payment-history"?prisma.payment.findMany({where:{order:{userId:user.id}},include:{order:{select:{number:true}}},orderBy:{createdAt:"desc"},take:50}):Promise.resolve([]),
    section==="downloads"?prisma.orderItem.findMany({where:{order:{userId:user.id,status:"PAID"}},include:{product:{select:{id:true,name:true}}},distinct:["productId"]}):Promise.resolve([]),
  ]);
  const licensesWithKeys=section==="my-licenses"?licenses.map((license)=>({...license,key:decryptLicenseKey(license.keyEncrypted)})):[];
  return <main className="inner-page"><AppHeader /><div className="dashboard-layout"><aside className="dashboard-sidebar"><b>Customer Area</b>{labels.map((label)=><Link className={label===title?"active":""} href={label==="Overview"?"/dashboard":`/dashboard/${label.toLowerCase().replaceAll(" ","-")}`} key={label}>{label}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>CUSTOMER DASHBOARD</span><h1>{title}</h1></div></div>
    {["orders","my-purchases"].includes(section)&&<section className="dashboard-empty"><h2>{title}</h2>{orders.length?orders.map((order)=><div className="data-row" key={order.id}><b>#{order.number}</b><span>{order.items.map((item)=>`${item.product.name} × ${item.quantity}`).join(", ")}</span><strong>${(order.totalAmount/100).toFixed(2)}</strong><em>{order.status}</em></div>):<p>No purchase history yet.</p>}</section>}
    {section==="payment-history"&&<section className="dashboard-empty"><h2>Payment History</h2>{payments.length?payments.map((payment)=><div className="data-row" key={payment.id}><b>#{payment.order.number}</b><span>{payment.provider}</span><strong>${(payment.amount/100).toFixed(2)}</strong><em>{payment.status}</em></div>):<p>No payments found.</p>}</section>}
    {section==="downloads"&&<section className="dashboard-empty"><h2>Downloads</h2>{downloads.length?downloads.map((item)=><div className="download-row" key={item.product.id}><span>{item.product.name}</span><a href={`/api/downloads/${encodeURIComponent(item.product.id)}`}>Download</a></div>):<p>Paid purchases with downloadable files will appear here.</p>}</section>}
    {section==="my-licenses"&&<section className="dashboard-empty"><h2>My Licenses</h2>{licensesWithKeys.length?licensesWithKeys.map((license)=><article key={license.id}><h3>{license.product.name} · {license.status}</h3><p>License key: <code>{license.key??`••••${license.keyLastFour}`}</code></p><p>Active accounts: {license.activations.length} / {license.activationLimit}</p>{license.status==="PENDING"&&<LicenseActivationForm licenseId={license.id}/>}</article>):<p>Licenses are created after verified payment.</p>}</section>}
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
    {["profile","settings"].includes(section)&&<section className="dashboard-empty"><h2>Account details</h2><p>Name: {user.name}</p><p>Email: {user.email}</p><p>Member since: {user.createdAt.toLocaleDateString()}</p></section>}
    {["security"].includes(section)&&<section className="dashboard-empty"><h2>Security</h2><p>Use a unique password for your AXEN account. Password reset and multi-factor authentication are not configured yet.</p></section>}
    {!["orders","my-purchases","payment-history","downloads","my-licenses","wishlist","support","notifications","profile","settings","security"].includes(section)&&<section className="dashboard-empty"><h2>{title}</h2><p>This account section is not available.</p></section>}
  </section></div></main>;
}
