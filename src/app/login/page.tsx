"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
export default function LoginPage(){
  const router=useRouter();
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  const [twoFactorRequired,setTwoFactorRequired]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    setError("");
    setLoading(true);
    const form=new FormData(event.currentTarget);
    const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.get("email"),password:form.get("password"),totpCode:form.get("totpCode")||undefined})});
    if(!response.ok){const data=await response.json().catch(()=>({error:"Unable to login"}));setError(data.error);setTwoFactorRequired(Boolean(data.twoFactorRequired));setLoading(false);return}
    const user=await response.json();
    const next=new URLSearchParams(window.location.search).get("next");
    if(next?.startsWith("/")&&!next.startsWith("//")){router.push(next);return}
    router.push(["ADMIN","SUPER_ADMIN","PRODUCT_MANAGER"].includes(user.role)?"/admin":"/dashboard");
  }
  return <main className="inner-page"><AppHeader/><section className="auth-shell"><form className="auth-card" onSubmit={submit}><span>AXENTRALAB ACCOUNT</span><h1>Welcome back</h1>{error&&<p role="alert" style={{color:"#ff9ab8"}}>{error}</p>}<label>Email address<input name="email" required type="email"/></label><label>Password<input name="password" required type="password" minLength={8}/></label>{twoFactorRequired&&<label>Authenticator code<input name="totpCode" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6}/></label>}<button type="submit" disabled={loading}>{loading?"Signing in...":"Login"}</button><p><Link href="/forgot-password">Forgot password?</Link></p><p>New customer? <Link href="/register">Create an account</Link></p></form></section></main>
}
