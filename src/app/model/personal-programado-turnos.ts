import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TurnoSupervision } from './registro-supervision';

export const TURNOS_PERSONAL: TurnoSupervision[] = ['M', 'T', 'N'];

export const PERSONAL_PREFIXES_CIRUGIA = ['c1', 'triaje', 'b02', 'b4', 'urpa'] as const;

type PersonalFieldKey<P extends string> =
  | `${P}PersEnfJefeM` | `${P}PersEnfAsistM` | `${P}PersTcasM`
  | `${P}PersEnfJefeT` | `${P}PersEnfAsistT` | `${P}PersTcasT`
  | `${P}PersEnfJefeN` | `${P}PersEnfAsistN` | `${P}PersTcasN`;

export type PersonalFields<P extends string> = {
  [K in PersonalFieldKey<P>]?: number | null;
};

export type CirugiaPersonalFields =
  PersonalFields<'c1'> &
  PersonalFields<'triaje'> &
  PersonalFields<'b02'> &
  PersonalFields<'b4'> &
  PersonalFields<'urpa'>;

export type ComplementarioPersonalFields = PersonalFields<'renal'> & PersonalFields<'ccee'>;

export interface ProgramadoSugerido {
  enfProgramado: number;
  tcaProgramado: number;
}

export function personalField(prefix: string, turno: TurnoSupervision, role: 'EnfJefe' | 'EnfAsist' | 'Tcas'): string {
  return `${prefix}Pers${role}${turno}`;
}

export function buildPersonalTurnoControls(fb: FormBuilder, prefix: string): Record<string, unknown> {
  const n = [0, [Validators.min(0)]];
  const controls: Record<string, unknown> = {};
  for (const t of TURNOS_PERSONAL) {
    controls[personalField(prefix, t, 'EnfJefe')] = n;
    controls[personalField(prefix, t, 'EnfAsist')] = n;
    controls[personalField(prefix, t, 'Tcas')] = n;
  }
  return controls;
}

export function patchPersonalTurnos(
  form: FormGroup,
  prefix: string,
  data: object | null | undefined
): void {
  const src = data as Record<string, unknown> | null | undefined;
  const patch: Record<string, number> = {};
  for (const t of TURNOS_PERSONAL) {
    for (const role of ['EnfJefe', 'EnfAsist', 'Tcas'] as const) {
      const key = personalField(prefix, t, role);
      patch[key] = Number(src?.[key]) || 0;
    }
  }
  form.patchValue(patch);
}

export function resetPersonalTurnos(form: FormGroup, prefix: string): void {
  patchPersonalTurnos(form, prefix, {});
}

export function enfTotalTurno(form: FormGroup, prefix: string, turno: TurnoSupervision): number {
  const j = Number(form.get(personalField(prefix, turno, 'EnfJefe'))?.value) || 0;
  const a = Number(form.get(personalField(prefix, turno, 'EnfAsist'))?.value) || 0;
  return j + a;
}
