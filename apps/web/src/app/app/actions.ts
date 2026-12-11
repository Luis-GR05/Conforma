"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CITIES, type CityId } from "@/lib/demo/data";
import { isDemoMode } from "@/lib/server/data-source";
import { clearSessionCookie, readSessionToken, requireViewer, setSessionCookie } from "@/lib/server/app/session";
import {
  addCenter,
  allowLoginAttempt,
  authenticate,
  clearLoginAttempts,
  CLOCK_ACTIONS,
  clockIn,
  createCompany,
  createSession,
  createUser,
  DEMO_ACCOUNTS,
  destroySession,
  findCompany,
  findUser,
  findUserByEmail,
  PLANS,
  removeCenter,
  setPassword,
  setUserActive,
  updateCompany,
  updateUser,
  verifyPassword,
  type PlanId,
  type Role,
} from "@/lib/server/app/store";

export interface FormState {
  ok: boolean;
  message: string | null;
}

const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });

const password = z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(128);
const email = z.string().trim().toLowerCase().email("Escribe un correo válido.");
const text = (label: string) => z.string().trim().min(1, `Falta ${label}.`).max(120);
const planId = z.enum(Object.keys(PLANS) as [PlanId, ...PlanId[]]);
const cityIds = Object.keys(CITIES) as [CityId, ...CityId[]];

function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa los datos del formulario.";
}

// ---------------------------------------------------------------------------
// Acceso

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ email, password: z.string().min(1, "Escribe tu contraseña.") }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!allowLoginAttempt(parsed.data.email)) return fail("Demasiados intentos. Espera unos minutos y vuelve a probar.");

  const user = authenticate(parsed.data.email, parsed.data.password);
  if (!user) return fail("El correo o la contraseña no son correctos, o la cuenta está desactivada.");
  clearLoginAttempts(parsed.data.email);
  await setSessionCookie(createSession(user.id));
  redirect("/app");
}

/** Solo en la versión de ejemplo: entra directamente con una de las cuentas de prueba. */
export async function demoLogin(form: FormData): Promise<void> {
  if (!isDemoMode()) redirect("/entrar");
  const role = z.enum(["admin", "empresa", "cliente"]).safeParse(form.get("role"));
  if (!role.success) redirect("/entrar");
  const user = findUserByEmail(DEMO_ACCOUNTS[role.data as Role].email);
  if (!user) redirect("/entrar");
  await setSessionCookie(createSession(user.id));
  redirect("/app");
}

export async function logout(): Promise<void> {
  destroySession(await readSessionToken());
  await clearSessionCookie();
  redirect("/entrar");
}

export async function changeOwnPassword(_: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireViewer();
  const parsed = z
    .object({ current: z.string().min(1, "Escribe tu contraseña actual."), next: password, repeat: z.string() })
    .refine((v) => v.next === v.repeat, { message: "Las dos contraseñas nuevas no coinciden." })
    .safeParse({ current: form.get("current"), next: form.get("next"), repeat: form.get("repeat") });
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!verifyPassword(parsed.data.current, user.passwordHash)) return fail("La contraseña actual no es correcta.");
  setPassword(user.id, parsed.data.next);
  return done("Contraseña cambiada.");
}

// ---------------------------------------------------------------------------
// Fichaje (clientes)

export async function clock(_: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireViewer(["cliente"]);
  const action = z.enum(CLOCK_ACTIONS).safeParse(form.get("action"));
  if (!action.success) return fail("Acción no válida.");

  let trip;
  if (action.data === "desplazamiento") {
    const parsed = z
      .object({ from: z.enum(cityIds), to: z.enum(cityIds), mode: z.enum(["coche", "tren", "avion", "furgoneta"]), km: z.coerce.number().int().min(1).max(2000) })
      .refine((v) => v.from !== v.to, { message: "El origen y el destino tienen que ser distintos." })
      .safeParse({ from: form.get("from"), to: form.get("to"), mode: form.get("mode"), km: form.get("km") });
    if (!parsed.success) return fail(firstError(parsed.error));
    trip = parsed.data;
  }

  const place = z.string().trim().max(80).safeParse(form.get("place") ?? "");
  const result = clockIn(user.id, action.data, place.success && place.data ? place.data : null, trip);
  if (!result.ok) return fail(result.error);
  revalidatePath("/app", "layout");
  return done("Fichaje registrado.");
}

// ---------------------------------------------------------------------------
// Equipo (empresa y administrador)

/** La empresa solo gestiona su propia gente; el administrador, la de cualquier empresa. */
async function managerFor(companyId: string) {
  const viewer = await requireViewer(["empresa", "admin"]);
  if (viewer.user.role === "empresa" && viewer.user.companyId !== companyId) redirect("/app");
  return viewer;
}

export async function addUser(_: FormState, form: FormData): Promise<FormState> {
  const companyId = String(form.get("companyId") ?? "");
  const { user: actor } = await managerFor(companyId);
  const parsed = z
    .object({
      role: z.enum(["empresa", "cliente"]),
      name: text("el nombre"),
      email,
      password,
      jobTitle: z.string().trim().max(80),
      center: z.string().trim().max(80),
      weeklyHours: z.coerce.number().min(1).max(60),
    })
    .safeParse({
      role: form.get("role") ?? "cliente",
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
      jobTitle: form.get("jobTitle") ?? "",
      center: form.get("center") ?? "",
      weeklyHours: form.get("weeklyHours") ?? 40,
    });
  if (!parsed.success) return fail(firstError(parsed.error));
  // Las cuentas de empresa solo las crea el administrador.
  if (parsed.data.role === "empresa" && actor.role !== "admin") return fail("Solo el administrador puede crear cuentas de empresa.");

  const result = createUser({ companyId, ...parsed.data, center: parsed.data.center || null });
  if (!result.ok) return fail(result.error);
  revalidatePath("/app", "layout");
  return done(`${parsed.data.name} ya puede entrar con su correo y la contraseña que has puesto.`);
}

export async function toggleUser(form: FormData): Promise<void> {
  const target = findUser(String(form.get("userId") ?? ""));
  if (!target?.companyId) return;
  const { user: actor } = await managerFor(target.companyId);
  if (target.role === "empresa" && actor.role !== "admin") return;
  if (target.id === actor.id) return;
  setUserActive(target.id, form.get("active") === "true");
  revalidatePath("/app", "layout");
}

export async function resetUserPassword(_: FormState, form: FormData): Promise<FormState> {
  const target = findUser(String(form.get("userId") ?? ""));
  if (!target?.companyId) return fail("El usuario no existe.");
  const { user: actor } = await managerFor(target.companyId);
  if (target.role === "empresa" && actor.role !== "admin") return fail("Solo el administrador cambia contraseñas de empresa.");
  const parsed = password.safeParse(form.get("password"));
  if (!parsed.success) return fail(firstError(parsed.error));
  setPassword(target.id, parsed.data);
  return done(`Contraseña de ${target.name} cambiada.`);
}

export async function editUser(_: FormState, form: FormData): Promise<FormState> {
  const target = findUser(String(form.get("userId") ?? ""));
  if (!target?.companyId) return fail("El usuario no existe.");
  await managerFor(target.companyId);
  const company = findCompany(target.companyId)!;
  const parsed = z
    .object({ jobTitle: z.string().trim().max(80), center: z.string().trim().max(80), weeklyHours: z.coerce.number().min(1).max(60) })
    .safeParse({ jobTitle: form.get("jobTitle") ?? "", center: form.get("center") ?? "", weeklyHours: form.get("weeklyHours") ?? 40 });
  if (!parsed.success) return fail(firstError(parsed.error));
  updateUser(target.id, { ...parsed.data, center: company.centers.includes(parsed.data.center) ? parsed.data.center : null });
  revalidatePath("/app", "layout");
  return done("Datos guardados.");
}

// ---------------------------------------------------------------------------
// Empresas (solo administrador)

export async function addCompany(_: FormState, form: FormData): Promise<FormState> {
  await requireViewer(["admin"]);
  const parsed = z
    .object({
      name: text("el nombre de la empresa"),
      taxId: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8,10}$/, "El CIF debe tener entre 8 y 10 letras o números."),
      plan: planId,
      centers: z.string().max(400),
      managerName: text("el nombre del responsable"),
      managerEmail: email,
      managerPassword: password,
    })
    .safeParse(Object.fromEntries(["name", "taxId", "plan", "centers", "managerName", "managerEmail", "managerPassword"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) return fail(firstError(parsed.error));
  if (findUserByEmail(parsed.data.managerEmail)) return fail("Ya hay un usuario con ese correo.");

  const centers = [...new Set(parsed.data.centers.split(",").map((c) => c.trim()).filter(Boolean))];
  const company = createCompany({ name: parsed.data.name, taxId: parsed.data.taxId, plan: parsed.data.plan, centers });
  createUser({
    companyId: company.id,
    role: "empresa",
    name: parsed.data.managerName,
    email: parsed.data.managerEmail,
    password: parsed.data.managerPassword,
    jobTitle: "Responsable",
    center: centers[0] ?? null,
    weeklyHours: 40,
  });
  revalidatePath("/app", "layout");
  redirect(`/app/empresas/${company.id}`);
}

export async function changeCompany(_: FormState, form: FormData): Promise<FormState> {
  await requireViewer(["admin"]);
  const id = String(form.get("companyId") ?? "");
  const parsed = z.object({ plan: planId, active: z.enum(["true", "false"]) }).safeParse({ plan: form.get("plan"), active: form.get("active") });
  if (!parsed.success) return fail(firstError(parsed.error));
  const result = updateCompany(id, { plan: parsed.data.plan, active: parsed.data.active === "true" });
  if (!result.ok) return fail(result.error);
  revalidatePath("/app", "layout");
  return done("Cambios guardados.");
}

export async function addCompanyCenter(_: FormState, form: FormData): Promise<FormState> {
  await requireViewer(["admin"]);
  const parsed = text("el nombre del centro").safeParse(form.get("center"));
  if (!parsed.success) return fail(firstError(parsed.error));
  const result = addCenter(String(form.get("companyId") ?? ""), parsed.data);
  if (!result.ok) return fail(result.error);
  revalidatePath("/app", "layout");
  return done(`Centro «${parsed.data}» añadido.`);
}

export async function deleteCompanyCenter(form: FormData): Promise<void> {
  await requireViewer(["admin"]);
  removeCenter(String(form.get("companyId") ?? ""), String(form.get("center") ?? ""));
  revalidatePath("/app", "layout");
}
