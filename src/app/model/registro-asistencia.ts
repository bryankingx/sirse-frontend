import { TurnoSupervision } from './registro-supervision';

export interface RegistroAsistencia {
  id: number;
  fecha: string;
  turno: TurnoSupervision;
  acronimoId: number;
  acronimoUuhh: string;
  acronimoDesc?: string | null;

  enfProgramado?: number | null;
  enfFaltas?: number | null;
  enfDescMedico?: number | null;
  enfLicSinGoce?: number | null;
  enfVacInprevistas?: number | null;
  enfLicGravidez?: number | null;
  enfOtros?: number | null;

  tcaProgramado?: number | null;
  tcaFaltas?: number | null;
  tcaDescMedico?: number | null;
  tcaLicSinGoce?: number | null;
  tcaVacInprevistas?: number | null;
  tcaLicGravidez?: number | null;
  tcaOtros?: number | null;

  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface RegistroAsistenciaRequest {
  fecha: string;
  turno: TurnoSupervision;
  acronimoId: number;

  enfProgramado?: number | null;
  enfFaltas?: number | null;
  enfDescMedico?: number | null;
  enfLicSinGoce?: number | null;
  enfVacInprevistas?: number | null;
  enfLicGravidez?: number | null;
  enfOtros?: number | null;

  tcaProgramado?: number | null;
  tcaFaltas?: number | null;
  tcaDescMedico?: number | null;
  tcaLicSinGoce?: number | null;
  tcaVacInprevistas?: number | null;
  tcaLicGravidez?: number | null;
  tcaOtros?: number | null;
}

export interface CategoriaAsistencia {
  key: keyof Pick<
    RegistroAsistencia,
    | 'enfProgramado'
    | 'enfFaltas'
    | 'enfDescMedico'
    | 'enfLicSinGoce'
    | 'enfVacInprevistas'
    | 'enfLicGravidez'
    | 'enfOtros'
  >;
  tcaKey: keyof Pick<
    RegistroAsistencia,
    | 'tcaProgramado'
    | 'tcaFaltas'
    | 'tcaDescMedico'
    | 'tcaLicSinGoce'
    | 'tcaVacInprevistas'
    | 'tcaLicGravidez'
    | 'tcaOtros'
  >;
  label: string;
  labelCorto: string;
  /** Calculado desde supervisión — no editable en el formulario */
  programado?: boolean;
}

export const CATEGORIAS_ASISTENCIA: CategoriaAsistencia[] = [
  { key: 'enfProgramado', tcaKey: 'tcaProgramado', label: 'Programado', labelCorto: 'PROG.', programado: true },
  { key: 'enfFaltas', tcaKey: 'tcaFaltas', label: 'Faltas', labelCorto: 'FALTAS' },
  { key: 'enfDescMedico', tcaKey: 'tcaDescMedico', label: 'Desc. Médico', labelCorto: 'DESC. MED.' },
  { key: 'enfLicSinGoce', tcaKey: 'tcaLicSinGoce', label: 'Lic. Sin Goce', labelCorto: 'LIC. S/G' },
  { key: 'enfVacInprevistas', tcaKey: 'tcaVacInprevistas', label: 'Vac. Imprevistas', labelCorto: 'VAC. IMP.' },
  { key: 'enfLicGravidez', tcaKey: 'tcaLicGravidez', label: 'Lic. Gravidez', labelCorto: 'LIC. GRAV.' },
  { key: 'enfOtros', tcaKey: 'tcaOtros', label: 'Otros', labelCorto: 'OTROS' },
];
