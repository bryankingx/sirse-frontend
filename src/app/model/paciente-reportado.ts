import { TurnoSupervision } from './registro-supervision';

export type AreaPacientesReportados = 'MEDICINA' | 'CIRUGIA';

export const TURNO_PACIENTES_GENERAL = 'G' as const;
export type TurnoPacienteReportado = TurnoSupervision | typeof TURNO_PACIENTES_GENERAL;

export interface PacienteReportado {
  id: number;
  fecha: string;
  turno: TurnoPacienteReportado;
  area?: AreaPacientesReportados | null;
  pacienteId?: number | null;
  uuhh: string;
  cama?: string | null;
  fechaIngreso?: string | null;
  grado?: string | null;
  apellidosNombres: string;
  edad?: number | null;
  diagnosticoMedico?: string | null;
  observaciones?: string | null;
  orden: number;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface PacienteReportadoItemRequest {
  pacienteId?: number | null;
  uuhh: string;
  cama?: string | null;
  fechaIngreso?: string | null;
  grado?: string | null;
  apellidosNombres: string;
  edad?: number | null;
  diagnosticoMedico?: string | null;
  observaciones?: string | null;
}

export interface PacienteReportadoLoteRequest {
  fecha: string;
  turno: TurnoPacienteReportado;
  area: AreaPacientesReportados;
  pacientes: PacienteReportadoItemRequest[];
}
