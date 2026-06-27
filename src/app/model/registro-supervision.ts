export type AreaSupervision = 'MEDICINA' | 'CIRUGIA' | 'ASISTENCIA';
export type ModuloSupervisionKey = AreaSupervision | 'RESUMEN_ESTADISTICO';
export type TurnoSupervision = 'M' | 'T' | 'N' | '7';
export type TurnoSupervisionBase = 'M' | 'T' | 'N';

export const TURNO_7AM = '7' as const;
export const TURNO_NOCHE = 'N' as const;
export const TURNOS_UNIDAD_GRID: TurnoSupervision[] = ['M', 'T', 'N', '7'];

export interface RegistroSupervision {
  id: number;
  fecha: string;
  area: AreaSupervision;
  turno: TurnoSupervision;
  acronimoId: number;
  acronimoUuhh: string;
  acronimoDesc?: string | null;

  camasTropa?: number | null;
  camasCapacidad?: number | null;
  camasInoperativas?: number | null;

  pacientesTotal?: number | null;
  depNivelI?: number | null;
  depNivelII?: number | null;
  depNivelIII?: number | null;
  depNivelIV?: number | null;

  estadIngresos?: number | null;
  estadEgresosAlta?: number | null;
  estadEgresosFallecido?: number | null;
  estadTraslados?: number | null;
  estadDefunciones?: number | null;
  estadLe?: number | null;

  infTbc?: number | null;
  infHepatitis?: number | null;
  infHiv?: number | null;
  infLeishmania?: number | null;
  infMalaria?: number | null;
  infDengue?: number | null;
  infCovid?: number | null;
  infIts?: number | null;

  evLpp?: number | null;
  evFlebitis?: number | null;
  evCaidas?: number | null;
  evFugas?: number | null;
  evRams?: number | null;

  viaInfusionContinua?: number | null;
  viaVenoclisis?: number | null;
  viaCentral?: number | null;
  viaCateterPort?: number | null;

  riesgoLpp?: number | null;
  riesgoCaida?: number | null;
  riesgoOtros?: number | null;
  riesgoSuicidio?: number | null;

  persEnfJefe?: number | null;
  persEnfAsist?: number | null;
  persTcas?: number | null;

  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface RegistroSupervisionRequest {
  fecha: string;
  area: AreaSupervision;
  turno: TurnoSupervision;
  acronimoId: number;

  camasTropa?: number | null;
  camasCapacidad?: number | null;
  camasInoperativas?: number | null;

  pacientesTotal?: number | null;
  depNivelI?: number | null;
  depNivelII?: number | null;
  depNivelIII?: number | null;
  depNivelIV?: number | null;

  estadIngresos?: number | null;
  estadEgresosAlta?: number | null;
  estadEgresosFallecido?: number | null;
  estadTraslados?: number | null;
  estadDefunciones?: number | null;
  estadLe?: number | null;

  infTbc?: number | null;
  infHepatitis?: number | null;
  infHiv?: number | null;
  infLeishmania?: number | null;
  infMalaria?: number | null;
  infDengue?: number | null;
  infCovid?: number | null;
  infIts?: number | null;

  evLpp?: number | null;
  evFlebitis?: number | null;
  evCaidas?: number | null;
  evFugas?: number | null;
  evRams?: number | null;

  viaInfusionContinua?: number | null;
  viaVenoclisis?: number | null;
  viaCentral?: number | null;
  viaCateterPort?: number | null;

  riesgoLpp?: number | null;
  riesgoCaida?: number | null;
  riesgoOtros?: number | null;
  riesgoSuicidio?: number | null;

  persEnfJefe?: number | null;
  persEnfAsist?: number | null;
  persTcas?: number | null;
}

export const TURNOS: { value: TurnoSupervisionBase; label: string; desc: string }[] = [
  { value: 'M', label: 'M', desc: 'Mañana' },
  { value: 'T', label: 'T', desc: 'Tarde' },
  { value: 'N', label: 'N', desc: 'Noche' },
];

export const TURNOS_UNIDAD: { value: TurnoSupervision; label: string; desc: string }[] = [
  ...TURNOS,
  { value: '7', label: '7am', desc: '00:00 – 07:00' },
];

export function esTurnoSupervision(val: string): val is TurnoSupervision {
  return val === 'M' || val === 'T' || val === 'N' || val === '7';
}

export function normalizarTurnoSupervision(turno: string): TurnoSupervision | null {
  const t = turno.trim().toUpperCase();
  if (t === '7AM') return '7';
  return esTurnoSupervision(t) ? t : null;
}

export function filtrarTurnosSupervision(lista: string[]): TurnoSupervision[] {
  return lista.filter((t): t is TurnoSupervision => esTurnoSupervision(t));
}

export function etiquetaTurnoPill(turno: TurnoSupervision): string {
  return turno === '7' ? '7am' : turno;
}

export function turnoPlantilla7am(): TurnoSupervisionBase {
  return 'N';
}

export function esTurno7am(turno: TurnoSupervision): boolean {
  return turno === '7';
}

export interface AreaSupervisionConfig {
  key: ModuloSupervisionKey;
  titulo: string;
  tituloReporte: string;
  icono: string;
  habilitada: boolean;
  jefeTurnoN: boolean;
  /** acronimos = unidades UUHH */
  tipoVista?: 'acronimos';
}

export const AREAS_SUPERVISION: AreaSupervisionConfig[] = [
  {
    key: 'MEDICINA',
    titulo: 'ÁREA DE MEDICINA',
    tituloReporte: 'ÁREA DE MEDICINA',
    icono: 'medical_services',
    habilitada: true,
    jefeTurnoN: true,
  },
  {
    key: 'CIRUGIA',
    titulo: 'ÁREA DE CIRUGÍA',
    tituloReporte: 'ÁREA DE CIRUGÍA',
    icono: 'content_cut',
    habilitada: true,
    jefeTurnoN: false,
  },
  {
    key: 'ASISTENCIA',
    titulo: 'ASISTENCIA',
    tituloReporte: 'REGISTRO DIARIO DE ASISTENCIA DE ENFERMERÍA',
    icono: 'support_agent',
    habilitada: true,
    jefeTurnoN: true,
  },
  {
    key: 'RESUMEN_ESTADISTICO',
    titulo: 'RESUMEN ESTADÍSTICO',
    tituloReporte: 'RESUMEN ESTADÍSTICO FUENTE RONDAS DE SUPERVISIÓN',
    icono: 'summarize',
    habilitada: true,
    jefeTurnoN: false,
  },
];

export function configArea(key: AreaSupervision): AreaSupervisionConfig {
  return AREAS_SUPERVISION.find((a) => a.key === key) ?? AREAS_SUPERVISION[0];
}
