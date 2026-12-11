import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findCompany, sessionUser, SESSION_TTL_MS, type Company, type Role, type User } from "./store";

export const SESSION_COOKIE = "conforma_sesion";

export async function readSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<User | null> {
  return sessionUser(await readSessionToken());
}

export interface Viewer {
  user: User;
  company: Company | null;
}

/** Exige sesión y, si se indica, uno de los roles. Sin permiso vuelve al inicio de la app. */
export async function requireViewer(roles?: readonly Role[]): Promise<Viewer> {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (roles && !roles.includes(user.role)) redirect("/app");
  return { user, company: findCompany(user.companyId) ?? null };
}
