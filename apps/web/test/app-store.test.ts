import { beforeEach, describe, expect, it } from "vitest";
import {
  authenticate,
  clockIn,
  createCompany,
  createSession,
  createUser,
  DEMO_ACCOUNTS,
  daySegments,
  findUserByEmail,
  lastPosition,
  recordPosition,
  resetAppStore,
  seatsUsed,
  sessionUser,
  setUserActive,
  updateCompany,
} from "@/lib/server/app/store";

describe("app: cuentas, roles y fichaje", () => {
  beforeEach(() => resetAppStore());

  it("autentica las tres cuentas de ejemplo con su rol", () => {
    for (const role of ["admin", "empresa", "cliente"] as const) {
      const user = authenticate(DEMO_ACCOUNTS[role].email, DEMO_ACCOUNTS[role].password);
      expect(user?.role).toBe(role);
    }
    expect(authenticate(DEMO_ACCOUNTS.admin.email, "incorrecta")).toBeNull();
  });

  it("una sesión deja de valer al desactivar al usuario", () => {
    const user = findUserByEmail(DEMO_ACCOUNTS.cliente.email)!;
    const token = createSession(user.id);
    expect(sessionUser(token)?.id).toBe(user.id);
    setUserActive(user.id, false);
    expect(sessionUser(token)).toBeNull();
  });

  it("respeta las plazas del plan", () => {
    const company = createCompany({ name: "Prueba", taxId: "B00000000", plan: "basico", centers: [] });
    for (let i = 0; i < 10; i++) {
      expect(createUser({ companyId: company.id, role: "cliente", name: `P${i}`, email: `p${i}@x.example`, password: "12345678", jobTitle: "", center: null, weeklyHours: 40 }).ok).toBe(true);
    }
    expect(seatsUsed(company.id)).toBe(10);
    expect(createUser({ companyId: company.id, role: "cliente", name: "Extra", email: "extra@x.example", password: "12345678", jobTitle: "", center: null, weeklyHours: 40 }).ok).toBe(false);
    expect(updateCompany(company.id, { plan: "ruta" }).ok).toBe(true);
  });

  it("no deja entrar a nadie de una empresa desactivada", () => {
    updateCompany("nexo", { active: false });
    expect(authenticate(DEMO_ACCOUNTS.empresa.email, DEMO_ACCOUNTS.empresa.password)).toBeNull();
  });

  it("solo los clientes fichan y el viaje exige origen y destino", () => {
    const empresa = findUserByEmail(DEMO_ACCOUNTS.empresa.email)!;
    expect(clockIn(empresa.id, "entrada", null).ok).toBe(false);
    const elena = findUserByEmail("elena@nexosistemas.example")!;
    expect(clockIn(elena.id, "entrada", null).ok).toBe(true);
    expect(clockIn(elena.id, "desplazamiento", null).ok).toBe(false);
    expect(clockIn(elena.id, "desplazamiento", null, { from: "madrid", to: "toledo", mode: "coche", km: 72 }).ok).toBe(true);
    expect(clockIn(elena.id, "llegada", null).ok).toBe(true);
  });

  it("guarda la posición de la app solo con la jornada abierta", () => {
    const user = createUser({ companyId: findUserByEmail(DEMO_ACCOUNTS.cliente.email)!.companyId!, role: "cliente", name: "Ruta", email: "ruta@x.example", password: "12345678", jobTitle: "", center: null, weeklyHours: 40 });
    expect(user.ok).toBe(true);
    const id = findUserByEmail("ruta@x.example")!.id;
    const fix = { lat: 40.4168, lng: -3.7038, accuracy: 12, at: 1_000 };

    expect(daySegments(id)).toHaveLength(0);
    expect(recordPosition(id, fix).ok).toBe(false);

    expect(clockIn(id, "entrada", null).ok).toBe(true);
    expect(recordPosition(id, fix).ok).toBe(true);
    expect(recordPosition(id, { ...fix, lat: 0, at: 500 }).ok).toBe(true);
    expect(lastPosition(id)?.lat).toBe(40.4168);

    expect(clockIn(id, "salida", null).ok).toBe(true);
    expect(lastPosition(id)).toBeUndefined();
    expect(recordPosition(id, { ...fix, at: 2_000 }).ok).toBe(false);
  });
});
