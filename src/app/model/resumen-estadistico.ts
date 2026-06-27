import { TurnoSupervision } from './registro-supervision';

export interface ResumenInfectoFila {
  uuhh: string;
  tbc: number;
  hepatitis: number;
  ets: number;
  hiv: number;
  leishmania: number;
  malaria: number;
  dengue: number;
  covid: number;
  otros: number;
}

export interface ResumenEstadistico {
  fechaDesde: string;
  fechaHasta: string;
  turno: TurnoSupervision;
  ingresos: number;
  egresos: number;
  nacimientos: number;
  fallecidos: number;
  tramiteAlta: number;
  largaEstancia: number;
  depositados: number;
  camasInoperativas: number;
  camasAsignadas: number;
  camasDisponibles: number;
  cirugProgramadas: number;
  cirugSuspendidas: number;
  gradoI: number;
  gradoII: number;
  gradoIII: number;
  gradoIV: number;
  totalPacientesHosp: number;
  hospitalizadosEmergencia: number;
  tropaMedicina: number;
  tropaCirugia: number;
  tropaTotal: number;
  infeccionIntrahospitalaria: number;
  cirugiasEmergencia: number;
  atendidosUrpa: number;
  atendidosRecuper: number;
  atendidosURenal: number;
  atendidosTriaje: number;
  atendidosTopico: number;
  atendidosShockTrauma: number;
  atendidosRotonda: number;
  atendidosAislados: number;
  procedimientosC1: number;
  electroplexias: number;
  inyecAmbC5: number;
  caidas: number;
  fugas: number;
  flebitis: number;
  lpp: number;
  vPerifericas: number;
  vSalinas: number;
  vCentral: number;
  cateterPort: number;
  riesgoCaida: number;
  riesgoLpp: number;
  riesgoSuicidio: number;
  riesgoFuga: number;
  infectos: ResumenInfectoFila[];
}

export interface ResumenCampo {
  label: string;
  key: keyof ResumenEstadistico;
}

export const RESUMEN_MOVIMIENTO: ResumenCampo[] = [
  { label: 'INGRESOS', key: 'ingresos' },
  { label: 'EGRESOS', key: 'egresos' },
  { label: 'NACIMIENTOS', key: 'nacimientos' },
  { label: 'FALLECIDOS', key: 'fallecidos' },
  { label: 'EN TRAMITE DE ALTA', key: 'tramiteAlta' },
  { label: 'CON LARGA ESTANCIA', key: 'largaEstancia' },
  { label: 'Nº DE DEPOSITADOS', key: 'depositados' },
  { label: 'CAMAS INOPERATIVAS', key: 'camasInoperativas' },
  { label: 'CAMAS ASIGNADAS', key: 'camasAsignadas' },
  { label: 'CAMAS DISPONIBLES', key: 'camasDisponibles' },
  { label: 'Nº DE CIRUG PROGRAM', key: 'cirugProgramadas' },
  { label: 'Nº DE CIRUG SUSPEND', key: 'cirugSuspendidas' },
];

export const RESUMEN_DEPENDENCIA: ResumenCampo[] = [
  { label: 'GRADO I', key: 'gradoI' },
  { label: 'GRADO II', key: 'gradoII' },
  { label: 'GRADO III', key: 'gradoIII' },
  { label: 'GRADO IV', key: 'gradoIV' },
  { label: 'Nº TOTAL PACIENTES HOSP.', key: 'totalPacientesHosp' },
  { label: 'HOSPITALIZADOS EMERGENCIA', key: 'hospitalizadosEmergencia' },
  { label: 'TROPA — MEDICINA', key: 'tropaMedicina' },
  { label: 'TROPA — CIRUGÍA', key: 'tropaCirugia' },
  { label: 'TROPA — TOTAL', key: 'tropaTotal' },
  { label: 'INFECCIÓN INTRAHOSPITALARIA', key: 'infeccionIntrahospitalaria' },
  { label: 'Nº CIRUGÍAS POR EMERGENCIA', key: 'cirugiasEmergencia' },
];

export const RESUMEN_ATENCIONES: ResumenCampo[] = [
  { label: 'Nº ATENDIDOS URPA', key: 'atendidosUrpa' },
  { label: 'Nº ATEN EN RECUPER.', key: 'atendidosRecuper' },
  { label: 'Nº ATEN U. RENAL', key: 'atendidosURenal' },
  { label: 'Nº ATENDIDOS TRIAJE', key: 'atendidosTriaje' },
  { label: 'Nº ATENDIDOS TÓPICO', key: 'atendidosTopico' },
  { label: 'Nº ATND SHOCK TRAUMA', key: 'atendidosShockTrauma' },
  { label: 'Nº ATEND EN ROTONDA', key: 'atendidosRotonda' },
  { label: 'Nº ATEND EN AISLADOS', key: 'atendidosAislados' },
  { label: 'Nº PROCEDIMTOS (C-1)', key: 'procedimientosC1' },
  { label: 'Nº ELECTROPLEXIAS', key: 'electroplexias' },
  { label: 'Nº INYEC. AMB. C-5', key: 'inyecAmbC5' },
];

export const RESUMEN_INDICADORES: ResumenCampo[] = [
  { label: 'Nº CAÍDAS', key: 'caidas' },
  { label: 'Nº FUGAS', key: 'fugas' },
  { label: 'Nº FLEBITIS', key: 'flebitis' },
  { label: 'Nº LPP', key: 'lpp' },
  { label: 'Nº V. PERIFÉRICAS', key: 'vPerifericas' },
  { label: 'Nº V. SALINAS', key: 'vSalinas' },
  { label: 'Nº V. CENTRAL', key: 'vCentral' },
  { label: 'Nº CATÉTER PORT', key: 'cateterPort' },
  { label: 'Nº P CON RIESGO CAÍDA', key: 'riesgoCaida' },
  { label: 'Nº P CON RIESGO LPP', key: 'riesgoLpp' },
  { label: 'Nº P CON RIESGO SUICIDIO', key: 'riesgoSuicidio' },
  { label: 'Nº P CON RIESGO DE FUGA', key: 'riesgoFuga' },
];
