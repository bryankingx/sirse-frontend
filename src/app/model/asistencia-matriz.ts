import { CATEGORIAS_ASISTENCIA, RegistroAsistencia } from './registro-asistencia';
import { TurnoSupervision } from './registro-supervision';

export const TURNOS_ASISTENCIA: TurnoSupervision[] = ['M', 'T', 'N'];

export interface CeldaTurnoAsistencia {
  registroId: number | null;
  enfProgramado: number;
  enfFaltas: number;
  enfDescMedico: number;
  enfLicSinGoce: number;
  enfVacInprevistas: number;
  enfLicGravidez: number;
  enfOtros: number;
  tcaProgramado: number;
  tcaFaltas: number;
  tcaDescMedico: number;
  tcaLicSinGoce: number;
  tcaVacInprevistas: number;
  tcaLicGravidez: number;
  tcaOtros: number;
}

export function celdaKey(acronimoId: number, turno: TurnoSupervision): string {
  return `${acronimoId}_${turno}`;
}

export function celdaVacia(): CeldaTurnoAsistencia {
  return {
    registroId: null,
    enfProgramado: 0,
    enfFaltas: 0,
    enfDescMedico: 0,
    enfLicSinGoce: 0,
    enfVacInprevistas: 0,
    enfLicGravidez: 0,
    enfOtros: 0,
    tcaProgramado: 0,
    tcaFaltas: 0,
    tcaDescMedico: 0,
    tcaLicSinGoce: 0,
    tcaVacInprevistas: 0,
    tcaLicGravidez: 0,
    tcaOtros: 0,
  };
}

export function celdaDesdeRegistro(r: RegistroAsistencia): CeldaTurnoAsistencia {
  return {
    registroId: r.id,
    enfProgramado: r.enfProgramado ?? 0,
    enfFaltas: r.enfFaltas ?? 0,
    enfDescMedico: r.enfDescMedico ?? 0,
    enfLicSinGoce: r.enfLicSinGoce ?? 0,
    enfVacInprevistas: r.enfVacInprevistas ?? 0,
    enfLicGravidez: r.enfLicGravidez ?? 0,
    enfOtros: r.enfOtros ?? 0,
    tcaProgramado: r.tcaProgramado ?? 0,
    tcaFaltas: r.tcaFaltas ?? 0,
    tcaDescMedico: r.tcaDescMedico ?? 0,
    tcaLicSinGoce: r.tcaLicSinGoce ?? 0,
    tcaVacInprevistas: r.tcaVacInprevistas ?? 0,
    tcaLicGravidez: r.tcaLicGravidez ?? 0,
    tcaOtros: r.tcaOtros ?? 0,
  };
}

export function valorEnfCelda(celda: CeldaTurnoAsistencia, campo: (typeof CATEGORIAS_ASISTENCIA)[number]['key']): number {
  return celda[campo] ?? 0;
}

export function valorTcaCelda(celda: CeldaTurnoAsistencia, campo: (typeof CATEGORIAS_ASISTENCIA)[number]['tcaKey']): number {
  return celda[campo] ?? 0;
}
