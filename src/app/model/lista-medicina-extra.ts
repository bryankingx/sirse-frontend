import { TurnoSupervision } from './registro-supervision';

export type AreaExtraSupervision = 'MEDICINA' | 'CIRUGIA';

export const MOTIVOS_AUSENTISMO = [
  { value: 'CT', label: 'CT' },
  { value: 'F', label: 'F' },
  { value: 'DM', label: 'DM' },
  { value: 'DL', label: 'DL' },
  { value: 'RS', label: 'RS' },
  { value: 'PH', label: 'PH' },
  { value: 'LG', label: 'LG' },
  { value: 'COMISION', label: 'Comisión' },
  { value: 'DUELO', label: 'Duelo' },
  { value: 'OTRO', label: 'Otro' },
];

export const TURNOS_PERSONA_DMTN = [
  { value: 'D', label: 'D — Día' },
  { value: 'M', label: 'M — Mañana' },
  { value: 'T', label: 'T — Tarde' },
  { value: 'N', label: 'N — Noche' },
];

export const TURNOS_PERSONA_MTN = [
  { value: 'M', label: 'M — Mañana' },
  { value: 'T', label: 'T — Tarde' },
  { value: 'N', label: 'N — Noche' },
];

export interface MotivoAusentismoItem {
  uh?: string | null;
  go?: string | null;
  apellidosNombres: string;
  motivo?: string | null;
  turnoD?: boolean;
  turnoM?: boolean;
  turnoT?: boolean;
  turnoN?: boolean;
  fechaAusencia?: string | null;
}

export interface MotivoAusentismoLote {
  fecha: string;
  turno: TurnoSupervision;
  area: AreaExtraSupervision;
  registros: MotivoAusentismoItem[];
}

export interface RrhhDemandaItem {
  deFecha?: string | null;
  uh?: string | null;
  go?: string | null;
  apellidosNombres: string;
  ct?: boolean;
  ta?: boolean;
  rs?: boolean;
  turnoM?: boolean;
  turnoT?: boolean;
  turnoN?: boolean;
}

export interface RrhhDemandaLote {
  fecha: string;
  turno: TurnoSupervision;
  area: AreaExtraSupervision;
  registros: RrhhDemandaItem[];
}

export interface CoberturaAusentismoItem {
  uuhh?: string | null;
  go?: string | null;
  apellidosNombres: string;
  aUh?: string | null;
  cubreM?: boolean;
  cubreT?: boolean;
  cubreN?: boolean;
}

export interface CoberturaAusentismoLote {
  fecha: string;
  turno: TurnoSupervision;
  area: AreaExtraSupervision;
  registros: CoberturaAusentismoItem[];
}

export type ListaMedicinaModulo = 'motivo' | 'demanda' | 'cobertura';

export const LISTA_MEDICINA_MODULOS: Record<
  ListaMedicinaModulo,
  { titulo: string; subtitulo: string; icono: string }
> = {
  motivo: {
    titulo: 'MOTIVO DE AUSENTISMO',
    subtitulo: 'Registro de personal ausente por motivo',
    icono: 'event_busy',
  },
  demanda: {
    titulo: 'RR HH DEMANDA O AUSENTISMO',
    subtitulo: 'Demanda o ausentismo de recursos humanos',
    icono: 'badge',
  },
  cobertura: {
    titulo: 'COBERTURA AUSENTISMO / SOBRE DEMANDA',
    subtitulo: 'Cobertura por ausentismo o sobre demanda',
    icono: 'swap_horiz',
  },
};
