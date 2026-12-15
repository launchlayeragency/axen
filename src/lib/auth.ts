import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const cookieName = "axentralab_session";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) return null;
  return new TextEncoder().encode(value);
}

export async function createSession(userId: string, role: string, sessionVersion = 0) {
  const key = secret();
  if (!key) throw new Error("AUTH_SECRET is not configured");
  const token = await new SignJWT({ role, sessionVersion }).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime("7d").sign(key);
  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession() {
  const key = secret();
  if (!key) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    return { userId: payload.sub, role: payload.role as string, sessionVersion: payload.sessionVersion as number | undefined };
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}
