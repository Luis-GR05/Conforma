"use client";

import { addCompany, addCompanyCenter, changeCompany } from "@/app/app/actions";
import { ActionForm, Field, PasswordInput, Submit } from "./forms";

const PLAN_OPTIONS = [
  { id: "basico", label: "Básico · hasta 10 personas" },
  { id: "ruta", label: "En ruta · hasta 50 personas" },
  { id: "corporativo", label: "Corporativo · sin límite" },
] as const;

export function AddCompanyForm() {
  return (
    <ActionForm action={addCompany}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre de la empresa">
          <input name="name" required autoComplete="organization" className="input" />
        </Field>
        <Field label="CIF">
          <input name="taxId" required autoComplete="off" className="input uppercase" placeholder="B12345678" />
        </Field>
        <Field label="Plan">
          <select name="plan" defaultValue="ruta" className="input">
            {PLAN_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Centros o divisiones" hint="Separados por comas, por ejemplo: Madrid, Valencia">
          <input name="centers" autoComplete="off" className="input" />
        </Field>
      </div>
      <p className="border-t border-border pt-4 text-sm font-medium text-ink">Cuenta del responsable de la empresa</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Nombre">
          <input name="managerName" required autoComplete="off" className="input" />
        </Field>
        <Field label="Correo">
          <input name="managerEmail" type="email" required autoComplete="off" className="input" />
        </Field>
        <Field label="Contraseña inicial" hint="Al menos 8 caracteres.">
          <PasswordInput name="managerPassword" minLength={8} />
        </Field>
      </div>
      <Submit>Crear empresa</Submit>
    </ActionForm>
  );
}

export function CompanySettingsForm({ companyId, plan, active }: { companyId: string; plan: string; active: boolean }) {
  return (
    <ActionForm action={changeCompany} resetOnSuccess={false}>
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Plan">
        <select name="plan" defaultValue={plan} className="input">
          {PLAN_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Estado" hint="Al desactivarla, nadie de la empresa puede entrar.">
        <select name="active" defaultValue={String(active)} className="input">
          <option value="true">Activa</option>
          <option value="false">Desactivada</option>
        </select>
      </Field>
      <Submit className="btn btn-secondary">Guardar</Submit>
    </ActionForm>
  );
}

export function AddCenterForm({ companyId }: { companyId: string }) {
  return (
    <ActionForm action={addCompanyCenter} className="space-y-3">
      <input type="hidden" name="companyId" value={companyId} />
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="center">
          Nuevo centro
        </label>
        <input id="center" name="center" required placeholder="Nuevo centro" className="input" />
        <Submit className="btn btn-secondary shrink-0">Añadir</Submit>
      </div>
    </ActionForm>
  );
}
