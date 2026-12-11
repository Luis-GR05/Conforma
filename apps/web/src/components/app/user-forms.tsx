"use client";

import { addUser, editUser, resetUserPassword } from "@/app/app/actions";
import { ActionForm, Field, PasswordInput, Submit } from "./forms";

interface AddUserFormProps {
  companyId: string;
  centers: readonly string[];
  /** El administrador puede crear cuentas de empresa además de clientes. */
  allowCompanyRole?: boolean;
}

export function AddUserForm({ companyId, centers, allowCompanyRole = false }: AddUserFormProps) {
  return (
    <ActionForm action={addUser}>
      <input type="hidden" name="companyId" value={companyId} />
      <div className="grid gap-4 sm:grid-cols-2">
        {allowCompanyRole ? (
          <Field label="Rol">
            <select name="role" defaultValue="cliente" className="input">
              <option value="cliente">Cliente (ficha su jornada)</option>
              <option value="empresa">Empresa (gestiona el equipo)</option>
            </select>
          </Field>
        ) : (
          <input type="hidden" name="role" value="cliente" />
        )}
        <Field label="Nombre y apellidos">
          <input name="name" required autoComplete="off" className="input" />
        </Field>
        <Field label="Correo">
          <input name="email" type="email" required autoComplete="off" inputMode="email" className="input" />
        </Field>
        <Field label="Contraseña inicial" hint="Al menos 8 caracteres. Se la das a la persona.">
          <PasswordInput name="password" minLength={8} />
        </Field>
        <Field label="Puesto">
          <input name="jobTitle" autoComplete="off" className="input" placeholder="Técnico de campo" />
        </Field>
        <Field label="Centro">
          <select name="center" defaultValue="" className="input">
            <option value="">Sin centro</option>
            {centers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Horas a la semana">
          <input name="weeklyHours" type="number" inputMode="decimal" min={1} max={60} step={0.5} defaultValue={40} className="input" />
        </Field>
      </div>
      <Submit>Dar de alta</Submit>
    </ActionForm>
  );
}

export function EditUserForm({ userId, centers, jobTitle, center, weeklyHours }: { userId: string; centers: readonly string[]; jobTitle: string; center: string | null; weeklyHours: number }) {
  return (
    <ActionForm action={editUser} resetOnSuccess={false}>
      <input type="hidden" name="userId" value={userId} />
      <Field label="Puesto">
        <input name="jobTitle" defaultValue={jobTitle} className="input" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Centro">
          <select name="center" defaultValue={center ?? ""} className="input">
            <option value="">Sin centro</option>
            {centers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Horas semanales">
          <input name="weeklyHours" type="number" min={1} max={60} step={0.5} defaultValue={weeklyHours} className="input" />
        </Field>
      </div>
      <Submit className="btn btn-secondary">Guardar</Submit>
    </ActionForm>
  );
}

export function ResetPasswordForm({ userId }: { userId: string }) {
  return (
    <ActionForm action={resetUserPassword}>
      <input type="hidden" name="userId" value={userId} />
      <Field label="Nueva contraseña" hint="Al menos 8 caracteres.">
        <PasswordInput name="password" minLength={8} />
      </Field>
      <Submit className="btn btn-secondary">Cambiar contraseña</Submit>
    </ActionForm>
  );
}
