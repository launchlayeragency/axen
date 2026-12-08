"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
export default function RegisterPage(){
  const router=useRouter();
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");setLoading(true);
    const form=new FormData(event.currentTarget);
    const response=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:form.get("name"),email:form.get("email"),password:form.get("password")})});
    if(!response.ok){const data=await response.json().catch(()=>({error:"Unable to register"}));setError(data.error);setLoading(false);return}
    router.push("/dashboard");
  }
  return <main className="inner-page"><AppHeader/><section className="auth-shell"><form className="auth-card" onSubmit={submit}><span>CREATE ACCOUNT</span><h1>Join AXENTRALAB</h1>{error&&<p role="alert" style={{color:"#ff9ab8"}}>{error}</p>}<label>Full name<input name="name" required minLength={2}/></label><label>Email address<input name="email" required type="email"/></label><label>Password<input name="password" required type="password" minLength={10}/></label><button type="submit" disabled={loading}>{loading?"Creating account...":"Create Account"}</button><p>Already registered? <Link href="/login">Login</Link></p></form></section></main>
}
