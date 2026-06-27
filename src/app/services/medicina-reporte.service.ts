import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx-js-style';
import { Acronimo } from '../model/acronimo';
import { CirugiaReporteDia } from '../model/cirugia-reporte-dia';
import { ComplementarioMedicina } from '../model/complementario-medicina';
import {
  CoberturaAusentismoItem,
  MOTIVOS_AUSENTISMO,
  RrhhDemandaItem,
  MotivoAusentismoItem,
} from '../model/lista-medicina-extra';
import { PacienteReportado } from '../model/paciente-reportado';
import { personalField } from '../model/personal-programado-turnos';
import {
  AreaSupervision,
  RegistroSupervision,
  TURNOS_UNIDAD,
  TurnoSupervision,
  configArea,
} from '../model/registro-supervision';

export type TurnoAnexoMedicina = '7' | 'M' | 'T' | 'N';
export const TURNOS_ANEXO_MEDICINA: TurnoAnexoMedicina[] = ['7', 'M', 'T', 'N'];
export type TurnoAnexoListas = TurnoAnexoMedicina;
export const TURNOS_ANEXO_LISTAS = TURNOS_ANEXO_MEDICINA;

export interface AnexosListasReporte {
  fechaTexto: string;
  pacientes: Record<TurnoAnexoListas, PacienteReportado[]>;
  demanda: Record<TurnoAnexoListas, RrhhDemandaItem[]>;
  motivo: Record<TurnoAnexoListas, MotivoAusentismoItem[]>;
  cobertura: Record<TurnoAnexoListas, CoberturaAusentismoItem[]>;
}

/** @deprecated Use AnexosListasReporte */
export type MedicinaAnexosReporte = AnexosListasReporte;

interface CeldaTurno {
  M: number;
  T: number;
  N: number;
}

interface CeldaPacientesTotal {
  am7: number;
  M: number;
  T: number;
  N: number;
}

interface FilaReporte {
  uuhh: string;
  esTotal?: boolean;
  esParcial?: boolean;
  /** SUB TOTAL / SUB TOTAL PARCIAL: solo suma columnas de personal */
  soloPersonal?: boolean;
  /** TOTAL / TOTAL PARCIAL / TOTAL GENERAL: dos celdas agregadas */
  totalAgregado?: { enfermeras: number; tcas: number };
  camasTropa: number;
  camasCapacidad: number;
  camasInoperativas: number;
  pacientesTotal: CeldaPacientesTotal;
  depI: CeldaTurno;
  depII: CeldaTurno;
  depIII: CeldaTurno;
  depIV: CeldaTurno;
  estadIngresos: number;
  estadEgresosAlta: number;
  estadEgresosFallecido: number;
  estadTraslados: number;
  estadDefunciones: number;
  estadLe: number;
  infTbc: number;
  infHepatitis: number;
  infHiv: number;
  infLeishmania: number;
  infMalaria: number;
  infDengue: number;
  infCovid: number;
  infIts: number;
  evLpp: number;
  evFlebitis: number;
  evCaidas: number;
  evFugas: number;
  evRams: number;
  viaInfusionContinua: number;
  viaVenoclisis: number;
  viaCentral: number;
  viaCateterPort: number;
  riesgoLpp: number;
  riesgoCaida: number;
  riesgoOtros: number;
  riesgoSuicidio: number;
  persEnfJefe: CeldaTurno;
  persEnfAsist: CeldaTurno;
  persTcas: CeldaTurno;
  /** Complementario — unidad renal (columnas propias del reporte) */
  renalTurno1?: number;
  renalTurno2?: number;
  renalTurno3?: number;
  renalTurnoTotal?: number;
  renalAtencionAmb?: number;
  renalElectroplexias?: number;
  renalInyct?: number;
  renalObservaciones?: string;
}

interface ReporteMedicinaModel {
  titulo: string;
  subtitulo: string;
  fechaTexto: string;
  fechaIso: string;
  filasUnidades: FilaReporte[];
  filaSubTotal: FilaReporte;
  filaTotal: FilaReporte;
  filaRenal: FilaReporte;
  filaCcee: FilaReporte;
  filaSubTotalParcial: FilaReporte;
  filaTotalParcial: FilaReporte;
  filaTotalGeneral: FilaReporte;
  textoCcee: string;
}

interface ReporteCirugiaModel {
  subtitulo: string;
  fechaTexto: string;
  filasUnidades: FilaReporte[];
  filaSubTotal: FilaReporte;
  filaTotal: FilaReporte;
  filaC1: FilaReporte;
  filaTriaje: FilaReporte;
  filaB02: FilaReporte;
  filaB4: FilaReporte;
  filaUrpa: FilaReporte;
  filaSubTotalParcial: FilaReporte;
  filaTotalParcial: FilaReporte;
  filaTotalGeneral: FilaReporte;
  comp: CirugiaReporteDia;
  textoTriajeObs: string;
  textoB02: string;
  textoB4SuspObs: string;
  textoB4EmrgObs: string;
  textoUrpaObs: string;
}

const TURNOS_MTN: TurnoSupervision[] = ['M', 'T', 'N'];
/** Jefe M/T + Asist M/T/N + TCAS M/T/N */
const COLS_PERSONAL = 8;
/** UUHH + camas + pacientes + estad + infectos + eventos + vías + riesgo */
const COLS_ANTES_PERSONAL = 47;
const COLS_TOTAL = COLS_ANTES_PERSONAL + COLS_PERSONAL;
/** Columnas fijas de la fila UNIDAD RENAL (índice 0 = UUHH) */
const RENAL = {
  T1: 1,
  T2: 2,
  T3: 3,
  T_TOTAL_S: 4,
  T_TOTAL_E: 5,
  TURNOS_S: 1,
  TURNOS_E: 5,
  ATENC_S: 6,
  ATENC_E: 8,
  ELECTRO_S: 9,
  ELECTRO_E: 11,
  INYCT_S: 12,
  INYCT_E: 14,
  OBS_S: 15,
  OBS_E: 46,
  OBS_SPAN: 32,
} as const;
const ETIQUETA_UNIDAD_RENAL = 'UNIDAD RENAL';
const ETIQUETA_C1 = 'C1';
const ETIQUETA_TRIAJE = 'TRIAJE';
const ETIQUETA_B02 = 'B02';
const ETIQUETA_B4 = 'B4';
const ETIQUETA_URPA = 'URPA';
/** C1: 5 bloques × 4 turnos (7am/M/T/N) + N° Proc (M/T/N/Tot) = cols 1–20 */
const C1 = { DATA_S: 1, DATA_E: 20, EMPTY_S: 21, EMPTY_E: 46, EMPTY_SPAN: 26 } as const;
/** TRIAJE: 7am/M/T/N/Total = cols 1–5; observación 6–46 */
const TRIAJE = { DATA_S: 1, DATA_E: 5, TOTAL: 5, OBS_S: 6, OBS_E: 46 } as const;
/** B4: OPE 1–4, Susp 5–7, Emerg 8–10, obs susp 11–28, obs emerg 29–46 */
const B4 = {
  OPE_S: 1,
  OPE_E: 4,
  SUSP_S: 5,
  SUSP_E: 7,
  EMRG_S: 8,
  EMRG_E: 10,
  SUSP_OBS_S: 11,
  SUSP_OBS_E: 28,
  EMRG_OBS_S: 29,
  EMRG_OBS_E: 46,
} as const;
/** URPA: 7am/M/T/N = cols 1–4; observación 5–46 */
const URPA = { DATA_S: 1, DATA_E: 4, OBS_S: 5, OBS_E: 46 } as const;

@Injectable({ providedIn: 'root' })
export class SupervisionReporteService {
  imprimir(
    area: AreaSupervision,
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    complementario?: ComplementarioMedicina | null,
    reporteCirugia?: CirugiaReporteDia | null,
    anexosListas?: AnexosListasReporte | null
  ): void {
    if (area === 'MEDICINA') {
      this.imprimirPdfMedicina(acronimos, registros, fecha, complementario ?? null, anexosListas ?? null);
      return;
    }
    if (area === 'CIRUGIA') {
      this.imprimirPdfCirugia(acronimos, registros, fecha, reporteCirugia ?? null, anexosListas ?? null);
      return;
    }
    this.imprimirPdfGenerico(area, acronimos, registros, fecha);
  }

  exportarExcelMedicina(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    complementario?: ComplementarioMedicina | null
  ): void {
    const model = this.buildMedicinaModel(acronimos, registros, fecha, complementario ?? null);
    const wsData: (string | number)[][] = [];
    wsData.push(['REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC']);
    wsData.push([model.subtitulo]);
    wsData.push([`FECHA: ${model.fechaTexto}`]);
    wsData.push([]);
    wsData.push(...this.headerRowsMedicina());
    for (const f of model.filasUnidades) {
      wsData.push(this.filaToRow(f));
    }
    wsData.push(this.filaSubTotalToRow(model.filaSubTotal));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotal));
    wsData.push(...this.filaRenalHeadersToRows());
    wsData.push(this.filaRenalDataToRow(model.filaRenal));
    wsData.push(this.filaCceeToRow(model.filaCcee, model.textoCcee));
    wsData.push(this.filaSubTotalToRow(model.filaSubTotalParcial));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotalParcial));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotalGeneral));

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const border = {
      top: { style: 'thin', color: { rgb: '000000' } },
      bottom: { style: 'thin', color: { rgb: '000000' } },
      left: { style: 'thin', color: { rgb: '000000' } },
      right: { style: 'thin', color: { rgb: '000000' } },
    };
    const headerStyle = {
      font: { bold: true, sz: 8 },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      fill: { fgColor: { rgb: 'E8E8E8' } },
      border,
    };
    const titleStyle = {
      font: { bold: true, sz: 12 },
      alignment: { horizontal: 'center' },
    };
    const totalStyle = {
      font: { bold: true, sz: 8 },
      fill: { fgColor: { rgb: 'F0F0F0' } },
      border,
      alignment: { horizontal: 'center', vertical: 'center' },
    };

    const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1');
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (!ws[addr]) ws[addr] = { t: 's', v: '' };
        const cell = ws[addr];
        if (r <= 1) cell.s = titleStyle;
        else if (r === 4 || r === 5 || r === 6) cell.s = headerStyle;
        else if (r > 6) {
          const label = wsData[r]?.[0];
          if (typeof label === 'string' && (this.esSubTotalPorColumnas(label) || label.includes('TOTAL') || label === ETIQUETA_UNIDAD_RENAL || label.startsWith('CCEE')))
            cell.s = totalStyle;
          else cell.s = { font: { sz: 8 }, border, alignment: { horizontal: 'center', vertical: 'center' } };
        }
        if (c === 0 && r > 6 && typeof wsData[r]?.[0] === 'string' && String(wsData[r][0]).includes('\n')) {
          cell.s = {
            font: { bold: true, sz: 8 },
            fill: { fgColor: { rgb: 'F0F0F0' } },
            border,
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
          };
        } else if (c === 0 && r > 6 && typeof wsData[r]?.[0] === 'string' && this.esEtiquetaFilaResumen(wsData[r][0] as string)) {
          cell.s = {
            ...(cell.s as object),
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            font: { bold: true, sz: 8 },
          };
        } else if (c === 0 && r > 6) {
          cell.s = { ...(cell.s as object), alignment: { horizontal: 'left', vertical: 'center' }, font: { bold: true, sz: 8 } };
        }
        if (
          c >= RENAL.OBS_S &&
          c <= RENAL.OBS_E &&
          r > 6 &&
          r >= 2 &&
          wsData[r - 2]?.[0] === ETIQUETA_UNIDAD_RENAL
        ) {
          cell.s = {
            font: { sz: 8 },
            border,
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
      }
    }

    ws['!cols'] = Array(COLS_TOTAL).fill({ wch: 4 });
    ws['!cols'][0] = { wch: 16 };
    ws['!cols'][RENAL.T1] = { wch: 5 };
    ws['!cols'][RENAL.T2] = { wch: 5 };
    ws['!cols'][RENAL.T3] = { wch: 5 };
    ws['!cols'][RENAL.T_TOTAL_S] = { wch: 7 };
    ws['!cols'][RENAL.T_TOTAL_E] = { wch: 7 };
    for (let c = RENAL.ATENC_S; c <= RENAL.INYCT_E; c++) {
      ws['!cols'][c] = { wch: 12 };
    }
    ws['!cols'][RENAL.OBS_S] = { wch: 10 };
    const merges: XLSX.Range[] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: COLS_TOTAL - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: COLS_TOTAL - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: COLS_TOTAL - 1 } },
      ...this.headerMergesMedicina(4),
    ];
    merges.push(...this.footerMergesReporte(wsData, 4));
    ws['!merges'] = merges;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Medicina');
    XLSX.writeFile(wb, `Supervision_Medicina_${fecha}.xlsx`);
  }

  exportarExcelCirugia(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    reporteCirugia?: CirugiaReporteDia | null
  ): void {
    const model = this.buildCirugiaModel(acronimos, registros, fecha, reporteCirugia ?? null);
    const wsData: (string | number)[][] = [];
    wsData.push(['REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC']);
    wsData.push([model.subtitulo]);
    wsData.push([`FECHA: ${model.fechaTexto}`]);
    wsData.push([]);
    wsData.push(...this.headerRowsMedicina());
    for (const f of model.filasUnidades) {
      wsData.push(this.filaToRow(f));
    }
    wsData.push(this.filaSubTotalToRow(model.filaSubTotal));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotal));
    wsData.push(...this.filaC1HeadersToRows());
    wsData.push(this.filaC1DataToRow(model.comp, model.filaC1));
    wsData.push(...this.filaTriajeHeadersToRows());
    wsData.push(this.filaTriajeDataToRow(model.comp, model.filaTriaje, model.textoTriajeObs));
    wsData.push(this.filaB02ToRow(model.filaB02, model.textoB02));
    wsData.push(...this.filaB4HeadersToRows());
    wsData.push(...this.filaB4DataToRows(model.comp, model.filaB4, model.textoB4SuspObs, model.textoB4EmrgObs));
    wsData.push(...this.filaUrpaHeadersToRows());
    wsData.push(this.filaUrpaDataToRow(model.comp, model.filaUrpa, model.textoUrpaObs));
    wsData.push(this.filaSubTotalToRow(model.filaSubTotalParcial));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotalParcial));
    wsData.push(this.filaTotalAgregadoToRow(model.filaTotalGeneral));

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const border = {
      top: { style: 'thin', color: { rgb: '000000' } },
      bottom: { style: 'thin', color: { rgb: '000000' } },
      left: { style: 'thin', color: { rgb: '000000' } },
      right: { style: 'thin', color: { rgb: '000000' } },
    };
    const headerStyle = {
      font: { bold: true, sz: 8 },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      fill: { fgColor: { rgb: 'E8E8E8' } },
      border,
    };
    const titleStyle = {
      font: { bold: true, sz: 12 },
      alignment: { horizontal: 'center' },
    };
    const totalStyle = {
      font: { bold: true, sz: 8 },
      fill: { fgColor: { rgb: 'F0F0F0' } },
      border,
      alignment: { horizontal: 'center', vertical: 'center' },
    };

    const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1');
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (!ws[addr]) ws[addr] = { t: 's', v: '' };
        const cell = ws[addr];
        if (r <= 1) cell.s = titleStyle;
        else if (r === 4 || r === 5 || r === 6) cell.s = headerStyle;
        else if (r > 6) {
          const label = wsData[r]?.[0];
          if (typeof label === 'string' && this.esFilaResumenReporte(label))
            cell.s = totalStyle;
          else cell.s = { font: { sz: 8 }, border, alignment: { horizontal: 'center', vertical: 'center' } };
        }
        if (c === 0 && r > 6 && typeof wsData[r]?.[0] === 'string' && String(wsData[r][0]).includes('\n')) {
          cell.s = {
            font: { bold: true, sz: 8 },
            fill: { fgColor: { rgb: 'F0F0F0' } },
            border,
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
          };
        } else if (c === 0 && r > 6 && typeof wsData[r]?.[0] === 'string' && this.esEtiquetaFilaResumen(wsData[r][0] as string)) {
          cell.s = {
            ...(cell.s as object),
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            font: { bold: true, sz: 8 },
          };
        } else if (c === 0 && r > 6) {
          cell.s = { ...(cell.s as object), alignment: { horizontal: 'left', vertical: 'center' }, font: { bold: true, sz: 8 } };
        }
        if (this.esCeldaObservacionCirugia(wsData, r, c)) {
          cell.s = {
            font: { sz: 8 },
            border,
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
        if (this.esCeldaDatosUrpa(wsData, r, c)) {
          cell.s = {
            font: { sz: 9 },
            border,
            alignment: { horizontal: 'center', vertical: 'center' },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
        if (this.esCeldaDatosB4(wsData, r, c)) {
          cell.s = {
            font: { sz: 9 },
            border,
            alignment: { horizontal: 'center', vertical: 'center' },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
        if (this.esCeldaDatosTriaje(wsData, r, c)) {
          cell.s = {
            font: { sz: 9 },
            border,
            alignment: { horizontal: 'center', vertical: 'center' },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
        if (this.esCeldaDatosC1(wsData, r, c)) {
          cell.s = {
            font: { sz: 9 },
            border,
            alignment: { horizontal: 'center', vertical: 'center' },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
        if (this.esCeldaBlankC1(wsData, r, c)) {
          cell.s = { border, fill: { fgColor: { rgb: 'FFFFFF' } } };
        }
        if (
          c >= RENAL.OBS_S &&
          c <= RENAL.OBS_E &&
          r > 6 &&
          wsData[r - 2]?.[0] === ETIQUETA_UNIDAD_RENAL
        ) {
          cell.s = {
            font: { sz: 8 },
            border,
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            fill: { fgColor: { rgb: 'F0F0F0' } },
          };
        }
      }
    }

    const c1Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_C1);
    if (c1Row != null) {
      if (!ws['!rows']) ws['!rows'] = [];
      ws['!rows'][c1Row + 2] = { hpt: 24 };
    }
    const triajeRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_TRIAJE);
    if (triajeRow != null) {
      if (!ws['!rows']) ws['!rows'] = [];
      ws['!rows'][triajeRow + 1] = { hpt: 22 };
    }
    const b4Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_B4);
    if (b4Row != null) {
      if (!ws['!rows']) ws['!rows'] = [];
      ws['!rows'][b4Row + 2] = { hpt: 22 };
    }
    const urpaRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_URPA);
    if (urpaRow != null) {
      if (!ws['!rows']) ws['!rows'] = [];
      ws['!rows'][urpaRow + 1] = { hpt: 22 };
    }

    ws['!cols'] = Array(COLS_TOTAL).fill({ wch: 4 });
    ws['!cols'][0] = { wch: 16 };
    ws['!cols'][TRIAJE.TOTAL] = { wch: 8 };
    ws['!cols'][TRIAJE.OBS_S] = { wch: 10 };
    ws['!cols'][B4.SUSP_OBS_S] = { wch: 10 };
    ws['!cols'][B4.EMRG_OBS_S] = { wch: 10 };
    ws['!cols'][URPA.OBS_S] = { wch: 10 };
    const merges: XLSX.Range[] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: COLS_TOTAL - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: COLS_TOTAL - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: COLS_TOTAL - 1 } },
      ...this.headerMergesMedicina(4),
    ];
    merges.push(...this.footerMergesReporte(wsData, 4));
    ws['!merges'] = merges;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Cirugia');
    XLSX.writeFile(wb, `Supervision_Cirugia_${fecha}.xlsx`);
  }

  private imprimirPdfMedicina(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    complementario: ComplementarioMedicina | null,
    anexos: AnexosListasReporte | null
  ): void {
    const model = this.buildMedicinaModel(acronimos, registros, fecha, complementario);
    const filasHtml = [
      ...model.filasUnidades.map((f) => this.filaHtml(f)),
      this.filaSubTotalHtml(model.filaSubTotal),
      this.filaTotalAgregadoHtml(model.filaTotal),
      this.filaRenalHeadersHtml(),
      this.filaRenalHtml(model.filaRenal),
      this.filaCceeHtml(model.filaCcee, model.textoCcee),
      this.filaSubTotalHtml(model.filaSubTotalParcial),
      this.filaTotalAgregadoHtml(model.filaTotalParcial),
      this.filaTotalAgregadoHtml(model.filaTotalGeneral),
    ].join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <title>Reporte Medicina ${fecha}</title>
  <style>
    @page { size: landscape; margin: 6mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 7px; margin: 0; color: #000; }
    h1 { font-size: 11px; text-align: center; margin: 0 0 2px; letter-spacing: 0.5px; font-weight: bold; }
    h2 { font-size: 10px; text-align: center; margin: 0 0 4px; font-weight: bold; }
    .fecha { font-size: 9px; font-weight: bold; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #000; padding: 2px 1px; text-align: center; vertical-align: middle; word-wrap: break-word; line-height: 1.15; }
    th:first-child, td.uuhh {
      width: 58px; min-width: 58px; max-width: 64px;
      padding-left: 4px; padding-right: 3px;
      line-height: 1.25;
      word-break: keep-all;
      overflow-wrap: normal;
    }
    th { background: #e8e8e8; font-size: 6.5px; font-weight: bold; }
    .uuhh { font-weight: bold; text-align: left; font-size: 7px; }
    .fila-resumen { font-weight: bold; text-align: left; padding: 3px 6px; font-size: 7px; white-space: normal; }
    .total-row { background: #f0f0f0; font-weight: bold; }
    .grp { background: #d9d9d9; }
    .ccee-text { text-align: left; font-size: 7px; padding: 3px; white-space: pre-wrap; }
    .renal-label { vertical-align: middle; }
    .renal-hdr { font-size: 6.5px; line-height: 1.3; padding: 3px 4px; white-space: normal; }
    .renal-hdr-total { min-width: 42px; }
    .renal-hdr-proc { min-width: 48px; }
    .renal-obs { text-align: left; font-size: 7px; padding: 4px 6px; white-space: pre-wrap; vertical-align: middle; }
    ${this.cssAnexosListas()}
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <h1>REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC</h1>
  <h2>${model.subtitulo}</h2>
  <div class="fecha">FECHA: ${model.fechaTexto}</div>
  <table>
    <thead>
      <tr>
        <th rowspan="3">UUHH</th>
        <th colspan="3" class="grp">CAMAS</th>
        <th colspan="16" class="grp">PACIENTES</th>
        <th colspan="6" class="grp">ESTADÍSTICA</th>
        <th colspan="8" class="grp">INFECTOS</th>
        <th colspan="5" class="grp">EVENTOS ADV.</th>
        <th colspan="4" class="grp">VÍAS EV.</th>
        <th colspan="4" class="grp">RIESGO</th>
        <th colspan="${COLS_PERSONAL}" class="grp">PERSONAL PROGRAMADO</th>
      </tr>
      <tr>
        <th rowspan="2">Tropa</th><th rowspan="2">Cap.</th><th rowspan="2">Inop.</th>
        <th colspan="4">N° Total</th>
        <th colspan="3">Dep. I</th><th colspan="3">Dep. II</th><th colspan="3">Dep. III</th><th colspan="3">Dep. IV</th>
        <th rowspan="2">I</th><th colspan="2">E</th><th rowspan="2">TA</th><th rowspan="2">DE</th><th rowspan="2">LE</th>
        <th rowspan="2">TBC</th><th rowspan="2">HEP</th><th rowspan="2">HIV</th><th rowspan="2">LEISH</th>
        <th rowspan="2">MAL</th><th rowspan="2">DEN</th><th rowspan="2">COV</th><th rowspan="2">ITS</th>
        <th rowspan="2">LPP</th><th rowspan="2">FLEB</th><th rowspan="2">CAÍD</th><th rowspan="2">FUG</th><th rowspan="2">RAM</th>
        <th rowspan="2">I.C.</th><th rowspan="2">V.S.</th><th rowspan="2">V.C.</th><th rowspan="2">C.P.</th>
        <th rowspan="2">LPP</th><th rowspan="2">CAÍD</th><th rowspan="2">Otros</th><th rowspan="2">Suic.</th>
        <th colspan="2">Enf. Jefe</th><th colspan="3">Enf. Asist.</th><th colspan="3">TCAS</th>
      </tr>
      <tr>
        <th>7am</th><th>M</th><th>T</th><th>N</th>
        <th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>
        <th>A</th><th>F</th>
        <th>M</th><th>T</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>
      </tr>
    </thead>
    <tbody>${filasHtml}</tbody>
  </table>
  ${anexos ? this.htmlAnexosListas(anexos, 'ÁREA DE MEDICINA') : ''}
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;

    this.abrirVentanaImpresion(html);
  }

  private imprimirPdfCirugia(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    reporteCirugia: CirugiaReporteDia | null,
    anexos: AnexosListasReporte | null
  ): void {
    const model = this.buildCirugiaModel(acronimos, registros, fecha, reporteCirugia);
    const filasHtml = [
      ...model.filasUnidades.map((f) => this.filaHtml(f)),
      this.filaSubTotalHtml(model.filaSubTotal),
      this.filaTotalAgregadoHtml(model.filaTotal),
      this.filaC1HeadersHtml(),
      this.filaC1DataHtml(model.comp, model.filaC1),
      this.filaTriajeHeadersHtml(),
      this.filaTriajeDataHtml(model.comp, model.filaTriaje, model.textoTriajeObs),
      this.filaB02Html(model.filaB02, model.textoB02),
      this.filaB4HeadersHtml(model.textoB4SuspObs, model.textoB4EmrgObs),
      this.filaB4DataHtml(model.comp, model.filaB4),
      this.filaUrpaHeadersHtml(),
      this.filaUrpaDataHtml(model.comp, model.filaUrpa, model.textoUrpaObs),
      this.filaSubTotalHtml(model.filaSubTotalParcial),
      this.filaTotalAgregadoHtml(model.filaTotalParcial),
      this.filaTotalAgregadoHtml(model.filaTotalGeneral),
    ].join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <title>Reporte Cirugía ${fecha}</title>
  <style>
    @page { size: landscape; margin: 6mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 7px; margin: 0; color: #000; }
    h1 { font-size: 11px; text-align: center; margin: 0 0 2px; letter-spacing: 0.5px; font-weight: bold; }
    h2 { font-size: 10px; text-align: center; margin: 0 0 4px; font-weight: bold; }
    .fecha { font-size: 9px; font-weight: bold; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #000; padding: 2px 1px; text-align: center; vertical-align: middle; word-wrap: break-word; line-height: 1.15; }
    th:first-child, td.uuhh {
      width: 58px; min-width: 58px; max-width: 64px;
      padding-left: 4px; padding-right: 3px;
      line-height: 1.25;
      word-break: keep-all;
      overflow-wrap: normal;
    }
    th { background: #e8e8e8; font-size: 6.5px; font-weight: bold; }
    .uuhh { font-weight: bold; text-align: left; font-size: 7px; }
    .fila-resumen { font-weight: bold; text-align: left; padding: 3px 6px; font-size: 7px; white-space: normal; }
    .total-row { background: #f0f0f0; font-weight: bold; }
    .grp { background: #d9d9d9; }
    .ccee-text { text-align: left; font-size: 7px; padding: 3px; white-space: pre-wrap; }
    .comp-label { vertical-align: middle; }
    .comp-hdr { font-size: 6.5px; line-height: 1.3; padding: 3px 4px; white-space: normal; }
    .comp-hdr-total { min-width: 38px; white-space: nowrap; }
    .comp-val-total { min-width: 38px; }
    .comp-blank { background: #fff; vertical-align: middle; }
    tr.comp-data-row td.comp-val { padding: 7px 4px; font-size: 8.5px; line-height: 1.5; min-height: 22px; }
    .comp-obs { text-align: left; font-size: 7px; padding: 4px 6px; white-space: pre-wrap; vertical-align: middle; }
    ${this.cssAnexosListas()}
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <h1>REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC</h1>
  <h2>${model.subtitulo}</h2>
  <div class="fecha">FECHA: ${model.fechaTexto}</div>
  <table>
    <thead>
      <tr>
        <th rowspan="3">UUHH</th>
        <th colspan="3" class="grp">CAMAS</th>
        <th colspan="16" class="grp">PACIENTES</th>
        <th colspan="6" class="grp">ESTADÍSTICA</th>
        <th colspan="8" class="grp">INFECTOS</th>
        <th colspan="5" class="grp">EVENTOS ADV.</th>
        <th colspan="4" class="grp">VÍAS EV.</th>
        <th colspan="4" class="grp">RIESGO</th>
        <th colspan="${COLS_PERSONAL}" class="grp">PERSONAL PROGRAMADO</th>
      </tr>
      <tr>
        <th rowspan="2">Tropa</th><th rowspan="2">Cap.</th><th rowspan="2">Inop.</th>
        <th colspan="4">N° Total</th>
        <th colspan="3">Dep. I</th><th colspan="3">Dep. II</th><th colspan="3">Dep. III</th><th colspan="3">Dep. IV</th>
        <th rowspan="2">I</th><th colspan="2">E</th><th rowspan="2">TA</th><th rowspan="2">DE</th><th rowspan="2">LE</th>
        <th rowspan="2">TBC</th><th rowspan="2">HEP</th><th rowspan="2">HIV</th><th rowspan="2">LEISH</th>
        <th rowspan="2">MAL</th><th rowspan="2">DEN</th><th rowspan="2">COV</th><th rowspan="2">ITS</th>
        <th rowspan="2">LPP</th><th rowspan="2">FLEB</th><th rowspan="2">CAÍD</th><th rowspan="2">FUG</th><th rowspan="2">RAM</th>
        <th rowspan="2">I.C.</th><th rowspan="2">V.S.</th><th rowspan="2">V.C.</th><th rowspan="2">C.P.</th>
        <th rowspan="2">LPP</th><th rowspan="2">CAÍD</th><th rowspan="2">Otros</th><th rowspan="2">Suic.</th>
        <th colspan="2">Enf. Jefe</th><th colspan="3">Enf. Asist.</th><th colspan="3">TCAS</th>
      </tr>
      <tr>
        <th>7am</th><th>M</th><th>T</th><th>N</th>
        <th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>
        <th>A</th><th>F</th>
        <th>M</th><th>T</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>
      </tr>
    </thead>
    <tbody>${filasHtml}</tbody>
  </table>
  ${anexos ? this.htmlAnexosListas(anexos, 'ÁREA DE CIRUGÍA') : ''}
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;

    this.abrirVentanaImpresion(html);
  }

  private imprimirPdfGenerico(
    area: AreaSupervision,
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string
  ): void {
    const cfg = configArea(area);
    const jefeMt = !cfg.jefeTurnoN;
    const filas = this.construirFilasGenericas(acronimos, registros);
    const filasHtml = filas.map((f) => this.filaHtmlGenerica(f, jefeMt)).join('');
    const colsPersonal = jefeMt ? 8 : 9;
    const theadPersonal = jefeMt
      ? `<th colspan="2">Enf. Jefe</th><th colspan="3">Enf. Asist.</th><th colspan="3">TCAS</th>`
      : `<th colspan="3">Enf. Jefe</th><th colspan="3">Enf. Asist.</th><th colspan="3">TCAS</th>`;
    const theadTurnosPersonal = jefeMt
      ? `<th>M</th><th>T</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>`
      : `<th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>`;

    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/>
<title>Reporte ${cfg.tituloReporte}</title>
<style>@page{size:landscape;margin:8mm}body{font-family:Arial;font-size:7px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:2px;text-align:center}th{background:#e8e8e8}</style>
</head><body>
<h1 style="text-align:center;font-size:11px">REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC</h1>
<h2 style="text-align:center;font-size:10px">${cfg.tituloReporte}</h2>
<div style="text-align:center;font-weight:bold;margin-bottom:6px">FECHA ${this.formatearFecha(fecha)}</div>
<table><thead><tr>
<th rowspan="3">UUHH</th><th colspan="3">CAMAS</th><th colspan="15">PACIENTES</th><th colspan="6">ESTADÍSTICA</th>
<th colspan="8">INFECTOS</th><th colspan="5">EVENTOS</th><th colspan="4">VÍAS</th><th colspan="4">RIESGO</th>
<th colspan="${colsPersonal}">PERSONAL</th></tr>
<tr><th rowspan="2">T</th><th rowspan="2">C</th><th rowspan="2">I</th>
<th colspan="3">Total</th><th colspan="3">I</th><th colspan="3">II</th><th colspan="3">III</th><th colspan="3">IV</th>
<th rowspan="2">I</th><th colspan="2">E</th><th rowspan="2">TA</th><th rowspan="2">DE</th><th rowspan="2">LE</th>
<th rowspan="2">TBC</th><th rowspan="2">HEP</th><th rowspan="2">HIV</th><th rowspan="2">LEI</th><th rowspan="2">MAL</th><th rowspan="2">DEN</th><th rowspan="2">COV</th><th rowspan="2">ITS</th>
<th rowspan="2">LPP</th><th rowspan="2">FLE</th><th rowspan="2">CAI</th><th rowspan="2">FUG</th><th rowspan="2">RAM</th>
<th rowspan="2">IC</th><th rowspan="2">VS</th><th rowspan="2">VC</th><th rowspan="2">CP</th>
<th rowspan="2">LPP</th><th rowspan="2">CAI</th><th rowspan="2">Otr</th><th rowspan="2">Sui</th>
${theadPersonal}</tr>
<tr><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th><th>M</th><th>T</th><th>N</th>
<th>A</th><th>F</th>${theadTurnosPersonal}</tr></thead>
<tbody>${filasHtml}</tbody></table>
<script>window.onload=function(){window.print()}</script></body></html>`;
    this.abrirVentanaImpresion(html);
  }

  private abrirVentanaImpresion(html: string): void {
    const win = window.open('', '_blank', 'width=1400,height=900');
    if (!win) {
      alert('Permita ventanas emergentes para imprimir el reporte.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  private buildMedicinaModel(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    complementario: ComplementarioMedicina | null
  ): ReporteMedicinaModel {
    const comp = this.complementarioParaReporte(complementario, fecha);
    const filasUnidades = acronimos.map((a) => this.filaDesdeAcronimo(a, registros, true));
    const filaSubTotal = this.sumarSoloPersonal(filasUnidades, 'SUB TOTAL');
    const filaTotal = this.filaTotalAgregado(
      filasUnidades,
      'TOTAL',
      this.totalEnfermerasFilas(filasUnidades),
      this.totalTcasFilas(filasUnidades)
    );

    const filaRenal = this.filaRenal(comp);
    const filaCcee = this.filaCcee(comp);
    const textoCcee = comp.ccee?.trim() ?? '';
    const compRows = [filaRenal, filaCcee];

    const filaSubTotalParcial = this.sumarSoloPersonal(compRows, 'SUB TOTAL PARCIAL');
    const filaTotalParcial = this.filaTotalAgregado(
      compRows,
      'TOTAL PARCIAL',
      this.totalEnfermerasFilas(compRows),
      this.totalTcasFilas(compRows)
    );

    const todasPersonal = [...filasUnidades, ...compRows];
    const filaTotalGeneral = this.filaTotalAgregado(
      todasPersonal,
      'TOTAL GENERAL PERSONAL PROFESIONAL Y TECNICO',
      this.totalEnfermerasFilas(todasPersonal),
      this.totalTcasFilas(todasPersonal)
    );

    return {
      titulo: 'REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC',
      subtitulo: 'ÁREA DE MEDICINA',
      fechaTexto: this.formatearFecha(fecha),
      fechaIso: fecha,
      filasUnidades,
      filaSubTotal,
      filaTotal,
      filaRenal,
      filaCcee,
      filaSubTotalParcial,
      filaTotalParcial,
      filaTotalGeneral,
      textoCcee,
    };
  }

  /** Siempre incluye complementarios en el reporte (ceros si no hay registro del día). */
  private complementarioParaReporte(
    complementario: ComplementarioMedicina | null,
    fecha: string
  ): ComplementarioMedicina {
    return complementario ?? { id: 0, fecha };
  }

  private buildCirugiaModel(
    acronimos: Acronimo[],
    registros: RegistroSupervision[],
    fecha: string,
    reporteCirugia: CirugiaReporteDia | null
  ): ReporteCirugiaModel {
    const comp = this.cirugiaReporteParaReporte(reporteCirugia, fecha);
    const filasUnidades = acronimos.map((a) => this.filaDesdeAcronimo(a, registros, true));
    const filaSubTotal = this.sumarSoloPersonal(filasUnidades, 'SUB TOTAL');
    const filaTotal = this.filaTotalAgregado(
      filasUnidades,
      'TOTAL',
      this.totalEnfermerasFilas(filasUnidades),
      this.totalTcasFilas(filasUnidades)
    );

    const filaC1 = this.filaPersonalCirugia(comp, 'c1', ETIQUETA_C1);
    const filaTriaje = this.filaPersonalCirugia(comp, 'triaje', ETIQUETA_TRIAJE);
    const filaB02 = this.filaPersonalCirugia(comp, 'b02', ETIQUETA_B02);
    const filaB4 = this.filaPersonalCirugia(comp, 'b4', ETIQUETA_B4);
    const filaUrpa = this.filaPersonalCirugia(comp, 'urpa', ETIQUETA_URPA);
    const compRows = [filaC1, filaTriaje, filaB02, filaB4, filaUrpa];

    const filaSubTotalParcial = this.sumarSoloPersonal(compRows, 'SUB TOTAL PARCIAL');
    const filaTotalParcial = this.filaTotalAgregado(
      compRows,
      'TOTAL PARCIAL',
      this.totalEnfermerasFilas(compRows),
      this.totalTcasFilas(compRows)
    );
    const todasPersonal = [...filasUnidades, ...compRows];
    const filaTotalGeneral = this.filaTotalAgregado(
      todasPersonal,
      'TOTAL GENERAL PERSONAL PROFESIONAL Y TECNICO',
      this.totalEnfermerasFilas(todasPersonal),
      this.totalTcasFilas(todasPersonal)
    );

    return {
      subtitulo: 'ÁREA DE CIRUGÍA',
      fechaTexto: this.formatearFecha(fecha),
      filasUnidades,
      filaSubTotal,
      filaTotal,
      filaC1,
      filaTriaje,
      filaB02,
      filaB4,
      filaUrpa,
      filaSubTotalParcial,
      filaTotalParcial,
      filaTotalGeneral,
      comp,
      textoTriajeObs: comp.triajeObservacion?.trim() ?? '',
      textoB02: comp.b02?.trim() ?? '',
      textoB4SuspObs: comp.b4OpSuspObservacion?.trim() ?? '',
      textoB4EmrgObs: comp.b4OpEmrgObservacion?.trim() ?? '',
      textoUrpaObs: comp.urpaObservacion?.trim() ?? '',
    };
  }

  /** Siempre incluye complementarios Cirugía en el reporte (ceros si no hay registro del día). */
  private cirugiaReporteParaReporte(
    reporte: CirugiaReporteDia | null,
    fecha: string
  ): CirugiaReporteDia {
    return reporte ?? { id: 0, fecha };
  }

  private filaPersonalCirugia(c: CirugiaReporteDia, prefix: string, etiqueta: string): FilaReporte {
    const f = this.filaVacia(etiqueta);
    f.persEnfJefe = this.personalPrefix(c, prefix, 'EnfJefe');
    f.persEnfAsist = this.personalPrefix(c, prefix, 'EnfAsist');
    f.persTcas = this.personalPrefix(c, prefix, 'Tcas');
    return f;
  }

  private c1NumProcTotalComp(c: CirugiaReporteDia): number {
    const stored = this.val(c.c1NumProcTotal);
    if (stored) return stored;
    return this.val(c.c1NumProcM) + this.val(c.c1NumProcT) + this.val(c.c1NumProcN);
  }

  private triajeTotalComp(c: CirugiaReporteDia): number {
    const stored = this.val(c.triajeTotal);
    if (stored) return stored;
    return this.val(c.triaje7am) + this.val(c.triajeM) + this.val(c.triajeT) + this.val(c.triajeN);
  }

  private esFilaResumenReporte(label: string): boolean {
    return (
      this.esSubTotalPorColumnas(label) ||
      label === 'TOTAL' ||
      label === 'TOTAL PARCIAL' ||
      label.startsWith('TOTAL GENERAL') ||
      label === ETIQUETA_UNIDAD_RENAL ||
      label === 'CCEE' ||
      label === ETIQUETA_C1 ||
      label === ETIQUETA_TRIAJE ||
      label === ETIQUETA_B02 ||
      label === ETIQUETA_B4 ||
      label === ETIQUETA_URPA
    );
  }

  private esCeldaObservacionCirugia(wsData: (string | number)[][], r: number, c: number): boolean {
    const label = wsData[r]?.[0];
    if (typeof label !== 'string') return false;
    if (label === ETIQUETA_TRIAJE && c >= TRIAJE.OBS_S && c <= TRIAJE.OBS_E) return true;
    const triajeRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_TRIAJE);
    if (triajeRow != null && r === triajeRow + 1 && c >= TRIAJE.OBS_S && c <= TRIAJE.OBS_E) return true;
    if (label === ETIQUETA_B4 && c >= B4.SUSP_OBS_S && c <= B4.EMRG_OBS_E) return true;
    const b4Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_B4);
    if (b4Row != null && r >= b4Row + 1 && r <= b4Row + 2 && c >= B4.SUSP_OBS_S && c <= B4.EMRG_OBS_E) return true;
    if (label === ETIQUETA_URPA && c >= URPA.OBS_S && c <= URPA.OBS_E) return true;
    const urpaRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_URPA);
    if (urpaRow != null && r === urpaRow + 1 && c >= URPA.OBS_S && c <= URPA.OBS_E) return true;
    if (label === ETIQUETA_B02 && c >= 1 && c <= COLS_ANTES_PERSONAL - 1) return true;
    return false;
  }

  private filaIndiceEtiqueta(wsData: (string | number)[][], etiqueta: string): number | null {
    for (let i = 0; i < wsData.length; i++) {
      if (wsData[i]?.[0] === etiqueta) return i;
    }
    return null;
  }

  /** Fila de valores C1 (tercera fila del bloque: encabezados, turnos, datos). */
  private esCeldaDatosC1(wsData: (string | number)[][], r: number, c: number): boolean {
    const c1Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_C1);
    if (c1Row == null || r !== c1Row + 2) return false;
    return c >= C1.DATA_S && c <= C1.DATA_E;
  }

  /** Fila de valores TRIAJE (segunda fila del bloque). */
  private esCeldaDatosTriaje(wsData: (string | number)[][], r: number, c: number): boolean {
    const triajeRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_TRIAJE);
    if (triajeRow == null || r !== triajeRow + 1) return false;
    return c >= TRIAJE.DATA_S && c <= TRIAJE.DATA_E;
  }

  /** Fila de valores URPA (segunda fila del bloque). */
  private esCeldaDatosUrpa(wsData: (string | number)[][], r: number, c: number): boolean {
    const urpaRow = this.filaIndiceEtiqueta(wsData, ETIQUETA_URPA);
    if (urpaRow == null || r !== urpaRow + 1) return false;
    return c >= URPA.DATA_S && c <= URPA.DATA_E;
  }

  /** Valores numéricos B4 (tercera fila del bloque). */
  private esCeldaDatosB4(wsData: (string | number)[][], r: number, c: number): boolean {
    const b4Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_B4);
    if (b4Row == null || r !== b4Row + 2) return false;
    return c >= B4.OPE_S && c <= B4.EMRG_E;
  }

  /** Cuadro en blanco a la derecha de N° PROC C-1 (3 filas combinadas). */
  private esCeldaBlankC1(wsData: (string | number)[][], r: number, c: number): boolean {
    const c1Row = this.filaIndiceEtiqueta(wsData, ETIQUETA_C1);
    if (c1Row == null) return false;
    if (r < c1Row || r > c1Row + 2) return false;
    return c >= C1.EMPTY_S && c <= C1.EMPTY_E;
  }

  private personalToRowCells(f: FilaReporte, row: (string | number)[]): void {
    row[COLS_ANTES_PERSONAL] = this.fmt(f.persEnfJefe.M);
    row[COLS_ANTES_PERSONAL + 1] = this.fmt(f.persEnfJefe.T);
    row[COLS_ANTES_PERSONAL + 2] = this.fmt(f.persEnfAsist.M);
    row[COLS_ANTES_PERSONAL + 3] = this.fmt(f.persEnfAsist.T);
    row[COLS_ANTES_PERSONAL + 4] = this.fmt(f.persEnfAsist.N);
    row[COLS_ANTES_PERSONAL + 5] = this.fmt(f.persTcas.M);
    row[COLS_ANTES_PERSONAL + 6] = this.fmt(f.persTcas.T);
    row[COLS_ANTES_PERSONAL + 7] = this.fmt(f.persTcas.N);
  }

  private filaC1HeadersToRows(): (string | number)[][] {
    const r1 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r1[0] = ETIQUETA_C1;
    r1[C1.DATA_S] = 'SHOCK TRAUMA';
    r1[5] = 'TÓPICO';
    r1[9] = 'ROTONDA';
    r1[13] = 'AISLADOS';
    r1[17] = 'N° PROC C-1';
    const r2 = Array(COLS_TOTAL).fill('') as (string | number)[];
    for (let i = 0; i < 4; i++) {
      const base = C1.DATA_S + i * 4;
      r2[base] = '7am';
      r2[base + 1] = 'M';
      r2[base + 2] = 'T';
      r2[base + 3] = 'N';
    }
    r2[17] = 'M';
    r2[18] = 'T';
    r2[19] = 'N';
    r2[20] = 'Tot';
    return [r1, r2];
  }

  private filaC1DataToRow(c: CirugiaReporteDia, f: FilaReporte): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[C1.DATA_S] = this.compNum(c, 'c1ShockTrauma7am');
    row[2] = this.compNum(c, 'c1ShockTraumaM');
    row[3] = this.compNum(c, 'c1ShockTraumaT');
    row[4] = this.compNum(c, 'c1ShockTraumaN');
    row[5] = this.compNum(c, 'c1Topico7am');
    row[6] = this.compNum(c, 'c1TopicoM');
    row[7] = this.compNum(c, 'c1TopicoT');
    row[8] = this.compNum(c, 'c1TopicoN');
    row[9] = this.compNum(c, 'c1Rotonda7am');
    row[10] = this.compNum(c, 'c1RotondaM');
    row[11] = this.compNum(c, 'c1RotondaT');
    row[12] = this.compNum(c, 'c1RotondaN');
    row[13] = this.compNum(c, 'c1Aislados7am');
    row[14] = this.compNum(c, 'c1AisladosM');
    row[15] = this.compNum(c, 'c1AisladosT');
    row[16] = this.compNum(c, 'c1AisladosN');
    row[17] = this.compNum(c, 'c1NumProcM');
    row[18] = this.compNum(c, 'c1NumProcT');
    row[19] = this.compNum(c, 'c1NumProcN');
    row[20] = this.fmt(this.c1NumProcTotalComp(c));
    this.personalToRowCells(f, row);
    return row;
  }

  private filaTriajeHeadersToRows(): (string | number)[][] {
    const r1 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r1[0] = ETIQUETA_TRIAJE;
    r1[TRIAJE.DATA_S] = '7am';
    r1[2] = 'M';
    r1[3] = 'T';
    r1[4] = 'N';
    r1[5] = 'TOTAL';
    r1[TRIAJE.OBS_S] = 'OBSERVACIÓN';
    return [r1];
  }

  private filaTriajeDataToRow(c: CirugiaReporteDia, f: FilaReporte, obs: string): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[TRIAJE.DATA_S] = this.compNum(c, 'triaje7am');
    row[2] = this.compNum(c, 'triajeM');
    row[3] = this.compNum(c, 'triajeT');
    row[4] = this.compNum(c, 'triajeN');
    row[5] = this.fmt(this.triajeTotalComp(c));
    row[TRIAJE.OBS_S] = obs;
    this.personalToRowCells(f, row);
    return row;
  }

  private filaB02ToRow(f: FilaReporte, texto: string): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[0] = ETIQUETA_B02;
    row[1] = texto;
    this.personalToRowCells(f, row);
    return row;
  }

  private filaB4HeadersToRows(): (string | number)[][] {
    const r1 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r1[0] = ETIQUETA_B4;
    r1[B4.OPE_S] = 'OPE. PROGRAMADAS';
    r1[B4.SUSP_S] = 'OP. SUSP';
    r1[B4.EMRG_S] = 'OP. EMRG';
    r1[B4.SUSP_OBS_S] = 'OBS. OP. SUSP';
    r1[B4.EMRG_OBS_S] = 'OBS. OP. EMRG';
    return [r1];
  }

  /** Filas 2 y 3 del bloque B4: turnos + cuadros de observación, luego valores numéricos. */
  private filaB4DataToRows(
    c: CirugiaReporteDia,
    f: FilaReporte,
    suspObs: string,
    emrgObs: string
  ): (string | number)[][] {
    const rowTurnos = Array(COLS_TOTAL).fill('') as (string | number)[];
    rowTurnos[B4.OPE_S] = '7am';
    rowTurnos[2] = 'M';
    rowTurnos[3] = 'T';
    rowTurnos[4] = 'N';
    rowTurnos[B4.SUSP_S] = 'M';
    rowTurnos[6] = 'T';
    rowTurnos[7] = 'N';
    rowTurnos[B4.EMRG_S] = 'M';
    rowTurnos[9] = 'T';
    rowTurnos[10] = 'N';
    rowTurnos[B4.SUSP_OBS_S] = suspObs;
    rowTurnos[B4.EMRG_OBS_S] = emrgObs;

    const rowData = Array(COLS_TOTAL).fill('') as (string | number)[];
    rowData[B4.OPE_S] = this.compNum(c, 'b4OpeProgramadas7am');
    rowData[2] = this.compNum(c, 'b4OpeProgramadasM');
    rowData[3] = this.compNum(c, 'b4OpeProgramadasT');
    rowData[4] = this.compNum(c, 'b4OpeProgramadasN');
    rowData[B4.SUSP_S] = this.compNum(c, 'b4OpSuspM');
    rowData[6] = this.compNum(c, 'b4OpSuspT');
    rowData[7] = this.compNum(c, 'b4OpSuspN');
    rowData[B4.EMRG_S] = this.compNum(c, 'b4OpEmrgM');
    rowData[9] = this.compNum(c, 'b4OpEmrgT');
    rowData[10] = this.compNum(c, 'b4OpEmrgN');
    this.personalToRowCells(f, rowData);
    return [rowTurnos, rowData];
  }

  private filaUrpaHeadersToRows(): (string | number)[][] {
    const r1 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r1[0] = ETIQUETA_URPA;
    r1[URPA.DATA_S] = '7am';
    r1[2] = 'M';
    r1[3] = 'T';
    r1[4] = 'N';
    r1[URPA.OBS_S] = 'OBSERVACIÓN';
    return [r1];
  }

  private filaUrpaDataToRow(c: CirugiaReporteDia, f: FilaReporte, obs: string): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[URPA.DATA_S] = this.compNum(c, 'urpa7am');
    row[2] = this.compNum(c, 'urpaM');
    row[3] = this.compNum(c, 'urpaT');
    row[4] = this.compNum(c, 'urpaN');
    row[URPA.OBS_S] = obs;
    this.personalToRowCells(f, row);
    return row;
  }

  private mergesBloqueC1(r: number): XLSX.Range[] {
    return [
      { s: { r, c: 0 }, e: { r: r + 2, c: 0 } },
      { s: { r, c: 1 }, e: { r, c: 4 } },
      { s: { r, c: 5 }, e: { r, c: 8 } },
      { s: { r, c: 9 }, e: { r, c: 12 } },
      { s: { r, c: 13 }, e: { r, c: 16 } },
      { s: { r, c: 17 }, e: { r, c: 20 } },
      { s: { r, c: C1.EMPTY_S }, e: { r: r + 2, c: C1.EMPTY_E } },
      { s: { r, c: COLS_ANTES_PERSONAL }, e: { r: r + 1, c: COLS_TOTAL - 1 } },
    ];
  }

  private mergesBloqueTriaje(r: number): XLSX.Range[] {
    return [
      { s: { r, c: 0 }, e: { r: r + 1, c: 0 } },
      { s: { r, c: TRIAJE.OBS_S }, e: { r, c: TRIAJE.OBS_E } },
      { s: { r, c: COLS_ANTES_PERSONAL }, e: { r, c: COLS_TOTAL - 1 } },
      { s: { r: r + 1, c: TRIAJE.OBS_S }, e: { r: r + 1, c: TRIAJE.OBS_E } },
    ];
  }

  private mergesBloqueB4(r: number): XLSX.Range[] {
    return [
      { s: { r, c: 0 }, e: { r: r + 2, c: 0 } },
      { s: { r, c: B4.OPE_S }, e: { r, c: B4.OPE_E } },
      { s: { r, c: B4.SUSP_S }, e: { r, c: B4.SUSP_E } },
      { s: { r, c: B4.EMRG_S }, e: { r, c: B4.EMRG_E } },
      { s: { r, c: B4.SUSP_OBS_S }, e: { r, c: B4.SUSP_OBS_E } },
      { s: { r, c: B4.EMRG_OBS_S }, e: { r, c: B4.EMRG_OBS_E } },
      { s: { r, c: COLS_ANTES_PERSONAL }, e: { r: r + 1, c: COLS_TOTAL - 1 } },
      { s: { r: r + 1, c: B4.SUSP_OBS_S }, e: { r: r + 2, c: B4.SUSP_OBS_E } },
      { s: { r: r + 1, c: B4.EMRG_OBS_S }, e: { r: r + 2, c: B4.EMRG_OBS_E } },
    ];
  }

  private mergesBloqueUrpa(r: number): XLSX.Range[] {
    return [
      { s: { r, c: 0 }, e: { r: r + 1, c: 0 } },
      { s: { r, c: URPA.OBS_S }, e: { r, c: URPA.OBS_E } },
      { s: { r, c: COLS_ANTES_PERSONAL }, e: { r, c: COLS_TOTAL - 1 } },
      { s: { r: r + 1, c: URPA.OBS_S }, e: { r: r + 1, c: URPA.OBS_E } },
    ];
  }

  private headerRowsMedicina(): (string | number)[][] {
    const r1: (string | number)[] = [
      'UUHH', 'CAMAS', '', '', 'PACIENTES', ...Array(15).fill(''),
      'ESTADÍSTICA', ...Array(5).fill(''),
      'INFECTOS', ...Array(7).fill(''),
      'EVENTOS ADV.', ...Array(4).fill(''),
      'VÍAS EV.', ...Array(3).fill(''),
      'RIESGO', ...Array(3).fill(''),
      'PERSONAL PROGRAMADO', ...Array(7).fill(''),
    ];
    const r2: (string | number)[] = [
      '', 'Tropa', 'Cap.', 'Inop.',
      'N° Total', '', '', '',
      'Dep. I', '', '', 'Dep. II', '', '', 'Dep. III', '', '', 'Dep. IV', '', '',
      'I', 'E', '', 'TA', 'DE', 'LE',
      'TBC', 'HEP', 'HIV', 'LEISH', 'MAL', 'DEN', 'COV', 'ITS',
      'LPP', 'FLEB', 'CAÍD', 'FUG', 'RAM',
      'I.C.', 'V.S.', 'V.C.', 'C.P.',
      'LPP', 'CAÍD', 'Otros', 'Suic.',
      'Enf. Jefe', '', 'Enf. Asist.', '', '', 'TCAS', '', '',
    ];
    const r3: (string | number)[] = [
      '', '', '', '',
      '7am', 'M', 'T', 'N',
      'M', 'T', 'N', 'M', 'T', 'N', 'M', 'T', 'N', 'M', 'T', 'N',
      '', 'A', 'F', '', '', '',
      '', '', '', '', '', '', '', '',
      '', '', '', '', '',
      '', '', '', '',
      '', '', '', '',
      'M', 'T', 'M', 'T', 'N', 'M', 'T', 'N',
    ];
    return [r1, r2, r3];
  }

  private filaToRow(f: FilaReporte): (string | number)[] {
    return [
      f.uuhh,
      this.fmt(f.camasTropa), this.fmt(f.camasCapacidad), this.fmt(f.camasInoperativas),
      this.fmt(f.pacientesTotal.am7), this.fmt(f.pacientesTotal.M), this.fmt(f.pacientesTotal.T), this.fmt(f.pacientesTotal.N),
      this.fmt(f.depI.M), this.fmt(f.depI.T), this.fmt(f.depI.N),
      this.fmt(f.depII.M), this.fmt(f.depII.T), this.fmt(f.depII.N),
      this.fmt(f.depIII.M), this.fmt(f.depIII.T), this.fmt(f.depIII.N),
      this.fmt(f.depIV.M), this.fmt(f.depIV.T), this.fmt(f.depIV.N),
      this.fmt(f.estadIngresos), this.fmt(f.estadEgresosAlta), this.fmt(f.estadEgresosFallecido),
      this.fmt(f.estadTraslados), this.fmt(f.estadDefunciones), this.fmt(f.estadLe),
      this.fmt(f.infTbc), this.fmt(f.infHepatitis), this.fmt(f.infHiv), this.fmt(f.infLeishmania),
      this.fmt(f.infMalaria), this.fmt(f.infDengue), this.fmt(f.infCovid), this.fmt(f.infIts),
      this.fmt(f.evLpp), this.fmt(f.evFlebitis), this.fmt(f.evCaidas), this.fmt(f.evFugas), this.fmt(f.evRams),
      this.fmt(f.viaInfusionContinua), this.fmt(f.viaVenoclisis), this.fmt(f.viaCentral), this.fmt(f.viaCateterPort),
      this.fmt(f.riesgoLpp), this.fmt(f.riesgoCaida), this.fmt(f.riesgoOtros), this.fmt(f.riesgoSuicidio),
      this.fmt(f.persEnfJefe.M), this.fmt(f.persEnfJefe.T),
      this.fmt(f.persEnfAsist.M), this.fmt(f.persEnfAsist.T), this.fmt(f.persEnfAsist.N),
      this.fmt(f.persTcas.M), this.fmt(f.persTcas.T), this.fmt(f.persTcas.N),
    ];
  }

  private filaSubTotalToRow(f: FilaReporte): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[0] = f.uuhh === 'SUB TOTAL' ? 'SUB\nTOTAL' : f.uuhh === 'SUB TOTAL PARCIAL' ? 'SUB\nTOTAL PARCIAL' : f.uuhh;
    row[COLS_ANTES_PERSONAL] = this.fmt(f.persEnfJefe.M);
    row[COLS_ANTES_PERSONAL + 1] = this.fmt(f.persEnfJefe.T);
    row[COLS_ANTES_PERSONAL + 2] = this.fmt(f.persEnfAsist.M);
    row[COLS_ANTES_PERSONAL + 3] = this.fmt(f.persEnfAsist.T);
    row[COLS_ANTES_PERSONAL + 4] = this.fmt(f.persEnfAsist.N);
    row[COLS_ANTES_PERSONAL + 5] = this.fmt(f.persTcas.M);
    row[COLS_ANTES_PERSONAL + 6] = this.fmt(f.persTcas.T);
    row[COLS_ANTES_PERSONAL + 7] = this.fmt(f.persTcas.N);
    return row;
  }

  private filaTotalAgregadoToRow(f: FilaReporte): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[0] = f.uuhh;
    const t = f.totalAgregado ?? { enfermeras: 0, tcas: 0 };
    row[COLS_ANTES_PERSONAL] = this.fmt(t.enfermeras);
    row[COLS_ANTES_PERSONAL + 5] = this.fmt(t.tcas);
    return row;
  }

  private filaRenalHeadersToRows(): (string | number)[][] {
    const r1 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r1[0] = ETIQUETA_UNIDAD_RENAL;
    r1[RENAL.TURNOS_S] = 'TURNOS';
    r1[RENAL.ATENC_S] = 'ATENC. AMB.A41';
    r1[RENAL.ELECTRO_S] = 'ELECTRO PLEX. C-5';
    r1[RENAL.INYCT_S] = 'N° INYCT. AMB.C-5';
    r1[RENAL.OBS_S] = 'OBSERVACIONES';
    const r2 = Array(COLS_TOTAL).fill('') as (string | number)[];
    r2[RENAL.T1] = '1°';
    r2[RENAL.T2] = '2°';
    r2[RENAL.T3] = '3°';
    r2[RENAL.T_TOTAL_S] = 'TOTAL';
    return [r1, r2];
  }

  private filaRenalDataToRow(f: FilaReporte): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[RENAL.T1] = this.fmt(f.renalTurno1 ?? 0);
    row[RENAL.T2] = this.fmt(f.renalTurno2 ?? 0);
    row[RENAL.T3] = this.fmt(f.renalTurno3 ?? 0);
    row[RENAL.T_TOTAL_S] = this.fmt(f.renalTurnoTotal ?? 0);
    row[RENAL.ATENC_S] = this.fmt(f.renalAtencionAmb ?? 0);
    row[RENAL.ELECTRO_S] = this.fmt(f.renalElectroplexias ?? 0);
    row[RENAL.INYCT_S] = this.fmt(f.renalInyct ?? 0);
    row[RENAL.OBS_S] = f.renalObservaciones ?? '';
    row[COLS_ANTES_PERSONAL] = this.fmt(f.persEnfJefe.M);
    row[COLS_ANTES_PERSONAL + 1] = this.fmt(f.persEnfJefe.T);
    row[COLS_ANTES_PERSONAL + 2] = this.fmt(f.persEnfAsist.M);
    row[COLS_ANTES_PERSONAL + 3] = this.fmt(f.persEnfAsist.T);
    row[COLS_ANTES_PERSONAL + 4] = this.fmt(f.persEnfAsist.N);
    row[COLS_ANTES_PERSONAL + 5] = this.fmt(f.persTcas.M);
    row[COLS_ANTES_PERSONAL + 6] = this.fmt(f.persTcas.T);
    row[COLS_ANTES_PERSONAL + 7] = this.fmt(f.persTcas.N);
    return row;
  }

  private mergesBloqueRenal(r: number): XLSX.Range[] {
    return [
      { s: { r, c: 0 }, e: { r: r + 2, c: 0 } },
      { s: { r, c: RENAL.TURNOS_S }, e: { r, c: RENAL.TURNOS_E } },
      { s: { r, c: RENAL.ATENC_S }, e: { r: r + 1, c: RENAL.ATENC_E } },
      { s: { r, c: RENAL.ELECTRO_S }, e: { r: r + 1, c: RENAL.ELECTRO_E } },
      { s: { r, c: RENAL.INYCT_S }, e: { r: r + 1, c: RENAL.INYCT_E } },
      { s: { r, c: RENAL.OBS_S }, e: { r: r + 1, c: RENAL.OBS_E } },
      { s: { r, c: COLS_ANTES_PERSONAL }, e: { r: r + 1, c: COLS_TOTAL - 1 } },
      { s: { r: r + 1, c: RENAL.T_TOTAL_S }, e: { r: r + 1, c: RENAL.T_TOTAL_E } },
      { s: { r: r + 2, c: RENAL.T_TOTAL_S }, e: { r: r + 2, c: RENAL.T_TOTAL_E } },
      { s: { r: r + 2, c: RENAL.ATENC_S }, e: { r: r + 2, c: RENAL.ATENC_E } },
      { s: { r: r + 2, c: RENAL.ELECTRO_S }, e: { r: r + 2, c: RENAL.ELECTRO_E } },
      { s: { r: r + 2, c: RENAL.INYCT_S }, e: { r: r + 2, c: RENAL.INYCT_E } },
      { s: { r: r + 2, c: RENAL.OBS_S }, e: { r: r + 2, c: RENAL.OBS_E } },
    ];
  }

  private filaCceeToRow(f: FilaReporte, texto: string): (string | number)[] {
    const row = Array(COLS_TOTAL).fill('') as (string | number)[];
    row[0] = 'CCEE';
    row[1] = texto;
    row[COLS_ANTES_PERSONAL] = this.fmt(f.persEnfJefe.M);
    row[COLS_ANTES_PERSONAL + 1] = this.fmt(f.persEnfJefe.T);
    row[COLS_ANTES_PERSONAL + 2] = this.fmt(f.persEnfAsist.M);
    row[COLS_ANTES_PERSONAL + 3] = this.fmt(f.persEnfAsist.T);
    row[COLS_ANTES_PERSONAL + 4] = this.fmt(f.persEnfAsist.N);
    row[COLS_ANTES_PERSONAL + 5] = this.fmt(f.persTcas.M);
    row[COLS_ANTES_PERSONAL + 6] = this.fmt(f.persTcas.T);
    row[COLS_ANTES_PERSONAL + 7] = this.fmt(f.persTcas.N);
    return row;
  }

  private headerMergesMedicina(startRow: number): XLSX.Range[] {
    const r = startRow;
    return [
      { s: { r, c: 1 }, e: { r, c: 3 } },
      { s: { r, c: 4 }, e: { r, c: 19 } },
      { s: { r, c: 20 }, e: { r, c: 25 } },
      { s: { r, c: 26 }, e: { r, c: 33 } },
      { s: { r, c: 34 }, e: { r, c: 38 } },
      { s: { r, c: 39 }, e: { r, c: 42 } },
      { s: { r, c: 43 }, e: { r, c: 46 } },
      { s: { r, c: 47 }, e: { r, c: COLS_TOTAL - 1 } },
      { s: { r: r + 1, c: 4 }, e: { r: r + 1, c: 7 } },
      { s: { r: r + 1, c: 8 }, e: { r: r + 1, c: 10 } },
      { s: { r: r + 1, c: 11 }, e: { r: r + 1, c: 13 } },
      { s: { r: r + 1, c: 14 }, e: { r: r + 1, c: 16 } },
      { s: { r: r + 1, c: 17 }, e: { r: r + 1, c: 19 } },
      { s: { r: r + 1, c: 21 }, e: { r: r + 1, c: 22 } },
      { s: { r: r + 1, c: 47 }, e: { r: r + 1, c: 48 } },
      { s: { r: r + 1, c: 49 }, e: { r: r + 1, c: 51 } },
      { s: { r: r + 1, c: 52 }, e: { r: r + 1, c: 54 } },
    ];
  }

  private footerMergesReporte(wsData: (string | number)[][], headerStart: number): XLSX.Range[] {
    const merges: XLSX.Range[] = [];
    const dataStart = headerStart + 3;
    for (let r = dataStart; r < wsData.length; r++) {
      const label = wsData[r]?.[0];
      if (typeof label !== 'string') continue;
      if (
        label === 'TOTAL' ||
        label === 'TOTAL PARCIAL' ||
        label.startsWith('TOTAL GENERAL')
      ) {
        merges.push({ s: { r, c: 0 }, e: { r, c: COLS_ANTES_PERSONAL - 1 } });
        merges.push({ s: { r, c: COLS_ANTES_PERSONAL }, e: { r, c: COLS_ANTES_PERSONAL + 4 } });
        merges.push({ s: { r, c: COLS_ANTES_PERSONAL + 5 }, e: { r, c: COLS_TOTAL - 1 } });
      } else if (label === 'CCEE' || label === ETIQUETA_B02) {
        merges.push({ s: { r, c: 1 }, e: { r, c: COLS_ANTES_PERSONAL - 1 } });
      } else if (label === ETIQUETA_UNIDAD_RENAL) {
        merges.push(...this.mergesBloqueRenal(r));
      } else if (label === ETIQUETA_C1) {
        merges.push(...this.mergesBloqueC1(r));
      } else if (label === ETIQUETA_TRIAJE) {
        merges.push(...this.mergesBloqueTriaje(r));
      } else if (label === ETIQUETA_B4) {
        merges.push(...this.mergesBloqueB4(r));
      } else if (label === ETIQUETA_URPA) {
        merges.push(...this.mergesBloqueUrpa(r));
      }
    }
    return merges;
  }

  private filaVacia(etiqueta: string): FilaReporte {
    return {
      uuhh: etiqueta,
      camasTropa: 0, camasCapacidad: 0, camasInoperativas: 0,
      pacientesTotal: { am7: 0, M: 0, T: 0, N: 0 },
      depI: { M: 0, T: 0, N: 0 }, depII: { M: 0, T: 0, N: 0 },
      depIII: { M: 0, T: 0, N: 0 }, depIV: { M: 0, T: 0, N: 0 },
      estadIngresos: 0, estadEgresosAlta: 0, estadEgresosFallecido: 0,
      estadTraslados: 0, estadDefunciones: 0, estadLe: 0,
      infTbc: 0, infHepatitis: 0, infHiv: 0, infLeishmania: 0,
      infMalaria: 0, infDengue: 0, infCovid: 0, infIts: 0,
      evLpp: 0, evFlebitis: 0, evCaidas: 0, evFugas: 0, evRams: 0,
      viaInfusionContinua: 0, viaVenoclisis: 0, viaCentral: 0, viaCateterPort: 0,
      riesgoLpp: 0, riesgoCaida: 0, riesgoOtros: 0, riesgoSuicidio: 0,
      persEnfJefe: { M: 0, T: 0, N: 0 }, persEnfAsist: { M: 0, T: 0, N: 0 }, persTcas: { M: 0, T: 0, N: 0 },
    };
  }

  private filaRenal(c: ComplementarioMedicina): FilaReporte {
    const f = this.filaVacia(ETIQUETA_UNIDAD_RENAL);
    f.renalTurno1 = this.val(c.renalTurno1);
    f.renalTurno2 = this.val(c.renalTurno2);
    f.renalTurno3 = this.val(c.renalTurno3);
    f.renalTurnoTotal = this.val(c.renalTurnoTotal);
    f.renalAtencionAmb = this.val(c.atencionAmbA41);
    f.renalElectroplexias = this.val(c.electroplexiasC5);
    f.renalInyct = this.val(c.inyctAmbultC5);
    f.renalObservaciones = c.inyctAmbultC5Obs?.trim() ?? '';
    f.persEnfJefe = this.personalPrefix(c, 'renal', 'EnfJefe');
    f.persEnfAsist = this.personalPrefix(c, 'renal', 'EnfAsist');
    f.persTcas = this.personalPrefix(c, 'renal', 'Tcas');
    return f;
  }

  private filaCcee(c: ComplementarioMedicina): FilaReporte {
    const f = this.filaVacia('CCEE');
    f.persEnfJefe = this.personalPrefix(c, 'ccee', 'EnfJefe');
    f.persEnfAsist = this.personalPrefix(c, 'ccee', 'EnfAsist');
    f.persTcas = this.personalPrefix(c, 'ccee', 'Tcas');
    return f;
  }

  private personalPrefix(
    c: ComplementarioMedicina | CirugiaReporteDia,
    prefix: string,
    role: 'EnfJefe' | 'EnfAsist' | 'Tcas'
  ): CeldaTurno {
    const src = c as unknown as Record<string, unknown>;
    return {
      M: this.val(src[personalField(prefix, 'M', role)] as number),
      T: this.val(src[personalField(prefix, 'T', role)] as number),
      N: this.val(src[personalField(prefix, 'N', role)] as number),
    };
  }

  private sumarPersonal(filas: FilaReporte[]): { jefe: CeldaTurno; asist: CeldaTurno; tcas: CeldaTurno } {
    const jefe = { M: 0, T: 0, N: 0 };
    const asist = { M: 0, T: 0, N: 0 };
    const tcas = { M: 0, T: 0, N: 0 };
    for (const f of filas) {
      jefe.M += f.persEnfJefe.M; jefe.T += f.persEnfJefe.T; jefe.N += f.persEnfJefe.N;
      asist.M += f.persEnfAsist.M; asist.T += f.persEnfAsist.T; asist.N += f.persEnfAsist.N;
      tcas.M += f.persTcas.M; tcas.T += f.persTcas.T; tcas.N += f.persTcas.N;
    }
    return { jefe, asist, tcas };
  }

  private totalEnfermeras(f: FilaReporte): number {
    return f.persEnfJefe.M + f.persEnfJefe.T + f.persEnfAsist.M + f.persEnfAsist.T + f.persEnfAsist.N;
  }

  private totalTcas(f: FilaReporte): number {
    return f.persTcas.M + f.persTcas.T + f.persTcas.N;
  }

  private totalEnfermerasFilas(filas: FilaReporte[]): number {
    return filas.reduce((s, f) => s + this.totalEnfermeras(f), 0);
  }

  private totalTcasFilas(filas: FilaReporte[]): number {
    return filas.reduce((s, f) => s + this.totalTcas(f), 0);
  }

  private sumarSoloPersonal(filas: FilaReporte[], etiqueta: string): FilaReporte {
    const p = this.sumarPersonal(filas);
    const f = this.filaVacia(etiqueta);
    f.esTotal = true;
    f.soloPersonal = true;
    f.persEnfJefe = p.jefe;
    f.persEnfAsist = p.asist;
    f.persTcas = p.tcas;
    return f;
  }

  private filaTotalAgregado(
    filas: FilaReporte[],
    etiqueta: string,
    enfermeras: number,
    tcas: number
  ): FilaReporte {
    const f = this.filaVacia(etiqueta);
    f.esTotal = true;
    f.totalAgregado = { enfermeras, tcas };
    return f;
  }

  private val(n?: number | null): number {
    return n ?? 0;
  }

  private registro(
    registros: RegistroSupervision[],
    acronimoId: number,
    turno: TurnoSupervision
  ): RegistroSupervision | undefined {
    return registros.find((r) => r.acronimoId === acronimoId && r.turno === turno);
  }

  private celdaTurno(
    registros: RegistroSupervision[],
    acronimoId: number,
    campo: keyof RegistroSupervision
  ): CeldaTurno {
    return {
      M: this.val(this.registro(registros, acronimoId, 'M')?.[campo] as number),
      T: this.val(this.registro(registros, acronimoId, 'T')?.[campo] as number),
      N: this.val(this.registro(registros, acronimoId, 'N')?.[campo] as number),
    };
  }

  private celdaPacientesTotal(registros: RegistroSupervision[], acronimoId: number): CeldaPacientesTotal {
    return {
      am7: this.val(this.registro(registros, acronimoId, '7')?.pacientesTotal),
      M: this.val(this.registro(registros, acronimoId, 'M')?.pacientesTotal),
      T: this.val(this.registro(registros, acronimoId, 'T')?.pacientesTotal),
      N: this.val(this.registro(registros, acronimoId, 'N')?.pacientesTotal),
    };
  }

  private sumCelda(a: CeldaTurno, b: CeldaTurno): CeldaTurno {
    return { M: a.M + b.M, T: a.T + b.T, N: a.N + b.N };
  }

  private sumPacientes(a: CeldaPacientesTotal, b: CeldaPacientesTotal): CeldaPacientesTotal {
    return { am7: a.am7 + b.am7, M: a.M + b.M, T: a.T + b.T, N: a.N + b.N };
  }

  private sumCampoDia(
    registros: RegistroSupervision[],
    acronimoId: number,
    campo: keyof RegistroSupervision
  ): number {
    const turnos: TurnoSupervision[] = ['7', 'M', 'T', 'N'];
    return turnos.reduce(
      (s, t) => s + this.val(this.registro(registros, acronimoId, t)?.[campo] as number),
      0
    );
  }

  private primerCamas(
    registros: RegistroSupervision[],
    acronimoId: number,
    campo: keyof RegistroSupervision
  ): number {
    for (const t of ['M', 'T', 'N', '7'] as TurnoSupervision[]) {
      const r = this.registro(registros, acronimoId, t);
      if (r) return this.val(r[campo] as number);
    }
    return 0;
  }

  private filaDesdeAcronimo(
    acronimo: Acronimo,
    registros: RegistroSupervision[],
    con7am: boolean
  ): FilaReporte {
    const id = acronimo.id;
    return {
      uuhh: acronimo.uuhh,
      camasTropa: this.primerCamas(registros, id, 'camasTropa'),
      camasCapacidad: this.primerCamas(registros, id, 'camasCapacidad'),
      camasInoperativas: this.primerCamas(registros, id, 'camasInoperativas'),
      pacientesTotal: con7am
        ? this.celdaPacientesTotal(registros, id)
        : { am7: 0, ...this.celdaTurno(registros, id, 'pacientesTotal') },
      depI: this.celdaTurno(registros, id, 'depNivelI'),
      depII: this.celdaTurno(registros, id, 'depNivelII'),
      depIII: this.celdaTurno(registros, id, 'depNivelIII'),
      depIV: this.celdaTurno(registros, id, 'depNivelIV'),
      estadIngresos: this.sumCampoDia(registros, id, 'estadIngresos'),
      estadEgresosAlta: this.sumCampoDia(registros, id, 'estadEgresosAlta'),
      estadEgresosFallecido: this.sumCampoDia(registros, id, 'estadEgresosFallecido'),
      estadTraslados: this.sumCampoDia(registros, id, 'estadTraslados'),
      estadDefunciones: this.sumCampoDia(registros, id, 'estadDefunciones'),
      estadLe: this.sumCampoDia(registros, id, 'estadLe'),
      infTbc: this.sumCampoDia(registros, id, 'infTbc'),
      infHepatitis: this.sumCampoDia(registros, id, 'infHepatitis'),
      infHiv: this.sumCampoDia(registros, id, 'infHiv'),
      infLeishmania: this.sumCampoDia(registros, id, 'infLeishmania'),
      infMalaria: this.sumCampoDia(registros, id, 'infMalaria'),
      infDengue: this.sumCampoDia(registros, id, 'infDengue'),
      infCovid: this.sumCampoDia(registros, id, 'infCovid'),
      infIts: this.sumCampoDia(registros, id, 'infIts'),
      evLpp: this.sumCampoDia(registros, id, 'evLpp'),
      evFlebitis: this.sumCampoDia(registros, id, 'evFlebitis'),
      evCaidas: this.sumCampoDia(registros, id, 'evCaidas'),
      evFugas: this.sumCampoDia(registros, id, 'evFugas'),
      evRams: this.sumCampoDia(registros, id, 'evRams'),
      viaInfusionContinua: this.sumCampoDia(registros, id, 'viaInfusionContinua'),
      viaVenoclisis: this.sumCampoDia(registros, id, 'viaVenoclisis'),
      viaCentral: this.sumCampoDia(registros, id, 'viaCentral'),
      viaCateterPort: this.sumCampoDia(registros, id, 'viaCateterPort'),
      riesgoLpp: this.sumCampoDia(registros, id, 'riesgoLpp'),
      riesgoCaida: this.sumCampoDia(registros, id, 'riesgoCaida'),
      riesgoOtros: this.sumCampoDia(registros, id, 'riesgoOtros'),
      riesgoSuicidio: this.sumCampoDia(registros, id, 'riesgoSuicidio'),
      persEnfJefe: this.celdaTurno(registros, id, 'persEnfJefe'),
      persEnfAsist: this.celdaTurno(registros, id, 'persEnfAsist'),
      persTcas: this.celdaTurno(registros, id, 'persTcas'),
    };
  }

  private sumarFilas(filas: FilaReporte[], etiqueta: string): FilaReporte {
    const base = this.filaVacia(etiqueta);
    base.esTotal = true;
    for (const f of filas) {
      base.camasTropa += f.camasTropa;
      base.camasCapacidad += f.camasCapacidad;
      base.camasInoperativas += f.camasInoperativas;
      base.pacientesTotal = this.sumPacientes(base.pacientesTotal, f.pacientesTotal);
      base.depI = this.sumCelda(base.depI, f.depI);
      base.depII = this.sumCelda(base.depII, f.depII);
      base.depIII = this.sumCelda(base.depIII, f.depIII);
      base.depIV = this.sumCelda(base.depIV, f.depIV);
      base.estadIngresos += f.estadIngresos;
      base.estadEgresosAlta += f.estadEgresosAlta;
      base.estadEgresosFallecido += f.estadEgresosFallecido;
      base.estadTraslados += f.estadTraslados;
      base.estadDefunciones += f.estadDefunciones;
      base.estadLe += f.estadLe;
      base.infTbc += f.infTbc;
      base.infHepatitis += f.infHepatitis;
      base.infHiv += f.infHiv;
      base.infLeishmania += f.infLeishmania;
      base.infMalaria += f.infMalaria;
      base.infDengue += f.infDengue;
      base.infCovid += f.infCovid;
      base.infIts += f.infIts;
      base.evLpp += f.evLpp;
      base.evFlebitis += f.evFlebitis;
      base.evCaidas += f.evCaidas;
      base.evFugas += f.evFugas;
      base.evRams += f.evRams;
      base.viaInfusionContinua += f.viaInfusionContinua;
      base.viaVenoclisis += f.viaVenoclisis;
      base.viaCentral += f.viaCentral;
      base.viaCateterPort += f.viaCateterPort;
      base.riesgoLpp += f.riesgoLpp;
      base.riesgoCaida += f.riesgoCaida;
      base.riesgoOtros += f.riesgoOtros;
      base.riesgoSuicidio += f.riesgoSuicidio;
      base.persEnfJefe = this.sumCelda(base.persEnfJefe, f.persEnfJefe);
      base.persEnfAsist = this.sumCelda(base.persEnfAsist, f.persEnfAsist);
      base.persTcas = this.sumCelda(base.persTcas, f.persTcas);
    }
    return base;
  }

  private construirFilasGenericas(acronimos: Acronimo[], registros: RegistroSupervision[]): FilaReporte[] {
    const unidades = acronimos.map((a) => this.filaDesdeAcronimo(a, registros, false));
    if (!unidades.length) return unidades;
    return [...unidades, this.sumarFilas(unidades, 'SUB TOTAL'), this.sumarFilas(unidades, 'TOTAL')];
  }

  private fmt(n?: number | null): string | number {
    const v = this.val(n);
    return v === 0 ? '' : v;
  }

  private compNum(c: CirugiaReporteDia, key: keyof CirugiaReporteDia): string | number {
    return this.fmt(c[key] as number | null | undefined);
  }

  private celdaPacientesHtml(c: CeldaPacientesTotal): string {
    return `<td>${this.fmt(c.am7)}</td><td>${this.fmt(c.M)}</td><td>${this.fmt(c.T)}</td><td>${this.fmt(c.N)}</td>`;
  }

  private celdaTurnoHtml(c: CeldaTurno): string {
    return `<td>${this.fmt(c.M)}</td><td>${this.fmt(c.T)}</td><td>${this.fmt(c.N)}</td>`;
  }

  private celdaPersonalHtml(f: FilaReporte): string {
    return `<td>${this.fmt(f.persEnfJefe.M)}</td><td>${this.fmt(f.persEnfJefe.T)}</td>${this.celdaTurnoHtml(f.persEnfAsist)}${this.celdaTurnoHtml(f.persTcas)}`;
  }

  private colspanEtiquetaResumen(): number {
    return COLS_ANTES_PERSONAL;
  }

  private esEtiquetaFilaResumen(label: string): boolean {
    return (
      label === 'TOTAL' ||
      label === 'TOTAL PARCIAL' ||
      label.startsWith('TOTAL GENERAL')
    );
  }

  private esSubTotalPorColumnas(label: string): boolean {
    return label === 'SUB TOTAL' || label === 'SUB TOTAL PARCIAL';
  }

  private etiquetaUuhhHtml(texto: string): string {
    if (texto === 'SUB TOTAL') return 'SUB<br>TOTAL';
    if (texto === 'SUB TOTAL PARCIAL') return 'SUB<br>TOTAL PARCIAL';
    return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private celdasVaciasHtml(cantidad: number): string {
    return Array.from({ length: cantidad }, () => '<td></td>').join('');
  }

  private filaHtml(f: FilaReporte): string {
    const cls = f.esTotal ? ' class="total-row"' : '';
    return `<tr${cls}>
      <td class="uuhh">${f.uuhh}</td>
      <td>${this.fmt(f.camasTropa)}</td><td>${this.fmt(f.camasCapacidad)}</td><td>${this.fmt(f.camasInoperativas)}</td>
      ${this.celdaPacientesHtml(f.pacientesTotal)}
      ${this.celdaTurnoHtml(f.depI)}${this.celdaTurnoHtml(f.depII)}${this.celdaTurnoHtml(f.depIII)}${this.celdaTurnoHtml(f.depIV)}
      <td>${this.fmt(f.estadIngresos)}</td><td>${this.fmt(f.estadEgresosAlta)}</td><td>${this.fmt(f.estadEgresosFallecido)}</td>
      <td>${this.fmt(f.estadTraslados)}</td><td>${this.fmt(f.estadDefunciones)}</td><td>${this.fmt(f.estadLe)}</td>
      <td>${this.fmt(f.infTbc)}</td><td>${this.fmt(f.infHepatitis)}</td><td>${this.fmt(f.infHiv)}</td><td>${this.fmt(f.infLeishmania)}</td>
      <td>${this.fmt(f.infMalaria)}</td><td>${this.fmt(f.infDengue)}</td><td>${this.fmt(f.infCovid)}</td><td>${this.fmt(f.infIts)}</td>
      <td>${this.fmt(f.evLpp)}</td><td>${this.fmt(f.evFlebitis)}</td><td>${this.fmt(f.evCaidas)}</td><td>${this.fmt(f.evFugas)}</td><td>${this.fmt(f.evRams)}</td>
      <td>${this.fmt(f.viaInfusionContinua)}</td><td>${this.fmt(f.viaVenoclisis)}</td><td>${this.fmt(f.viaCentral)}</td><td>${this.fmt(f.viaCateterPort)}</td>
      <td>${this.fmt(f.riesgoLpp)}</td><td>${this.fmt(f.riesgoCaida)}</td><td>${this.fmt(f.riesgoOtros)}</td><td>${this.fmt(f.riesgoSuicidio)}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaSubTotalHtml(f: FilaReporte): string {
    return `<tr class="total-row">
      <td class="uuhh">${this.etiquetaUuhhHtml(f.uuhh)}</td>
      ${this.celdasVaciasHtml(COLS_ANTES_PERSONAL - 1)}
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaTotalAgregadoHtml(f: FilaReporte): string {
    const t = f.totalAgregado ?? { enfermeras: 0, tcas: 0 };
    return `<tr class="total-row">
      <td colspan="${this.colspanEtiquetaResumen()}" class="fila-resumen">${f.uuhh}</td>
      <td colspan="5">${this.fmt(t.enfermeras)}</td>
      <td colspan="3">${this.fmt(t.tcas)}</td>
    </tr>`;
  }

  private filaRenalHeadersHtml(): string {
    return `<tr class="total-row">
      <td class="uuhh renal-label" rowspan="3">UNIDAD<br>RENAL</td>
      <td colspan="5" class="renal-hdr">TURNOS</td>
      <td rowspan="2" colspan="3" class="renal-hdr renal-hdr-proc">ATENC.<br>AMB.A41</td>
      <td rowspan="2" colspan="3" class="renal-hdr renal-hdr-proc">ELECTRO<br>PLEX.<br>C-5</td>
      <td rowspan="2" colspan="3" class="renal-hdr renal-hdr-proc">N° INYCT.<br>AMB.C-5</td>
      <td rowspan="2" colspan="${RENAL.OBS_SPAN}" class="renal-hdr">OBSERVACIONES</td>
      <td rowspan="2" colspan="8" class="renal-hdr">PERSONAL<br>PROGRAMADO</td>
    </tr>
    <tr class="total-row">
      <td class="renal-hdr">1°</td><td class="renal-hdr">2°</td><td class="renal-hdr">3°</td>
      <td colspan="2" class="renal-hdr renal-hdr-total">TOTAL</td>
    </tr>`;
  }

  private filaRenalHtml(f: FilaReporte): string {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<tr class="total-row">
      <td>${this.fmt(f.renalTurno1 ?? 0)}</td><td>${this.fmt(f.renalTurno2 ?? 0)}</td><td>${this.fmt(f.renalTurno3 ?? 0)}</td>
      <td colspan="2">${this.fmt(f.renalTurnoTotal ?? 0)}</td>
      <td colspan="3">${this.fmt(f.renalAtencionAmb ?? 0)}</td>
      <td colspan="3">${this.fmt(f.renalElectroplexias ?? 0)}</td>
      <td colspan="3">${this.fmt(f.renalInyct ?? 0)}</td>
      <td colspan="${RENAL.OBS_SPAN}" class="renal-obs">${esc(f.renalObservaciones ?? '')}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaCceeHtml(f: FilaReporte, texto: string): string {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<tr class="total-row">
      <td class="uuhh">CCEE</td>
      <td colspan="${COLS_ANTES_PERSONAL - 1}" class="ccee-text">${esc(texto)}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private escHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private celdaCompValHtml(v: string | number, extraClass = ''): string {
    const cls = extraClass ? `comp-val ${extraClass}` : 'comp-val';
    return `<td class="${cls}">${v}</td>`;
  }

  private celdasTurno7Html(c: CirugiaReporteDia, p7: keyof CirugiaReporteDia, pM: keyof CirugiaReporteDia, pT: keyof CirugiaReporteDia, pN: keyof CirugiaReporteDia, data = false): string {
    const cell = (v: string | number) => (data ? this.celdaCompValHtml(v) : `<td>${v}</td>`);
    return `${cell(this.compNum(c, p7))}${cell(this.compNum(c, pM))}${cell(this.compNum(c, pT))}${cell(this.compNum(c, pN))}`;
  }

  private filaC1HeadersHtml(): string {
    return `<tr class="total-row">
      <td class="uuhh comp-label" rowspan="3">${ETIQUETA_C1}</td>
      <td colspan="4" class="comp-hdr">SHOCK TRAUMA</td>
      <td colspan="4" class="comp-hdr">TÓPICO</td>
      <td colspan="4" class="comp-hdr">ROTONDA</td>
      <td colspan="4" class="comp-hdr">AISLADOS</td>
      <td colspan="4" class="comp-hdr">N° PROC C-1</td>
      <td rowspan="3" colspan="${C1.EMPTY_SPAN}" class="comp-blank"></td>
      <td rowspan="2" colspan="${COLS_PERSONAL}" class="comp-hdr">PERSONAL<br>PROGRAMADO</td>
    </tr>
    <tr class="total-row">
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td><td class="comp-hdr">Tot</td>
    </tr>`;
  }

  private filaC1DataHtml(c: CirugiaReporteDia, f: FilaReporte): string {
    return `<tr class="total-row comp-data-row">
      ${this.celdasTurno7Html(c, 'c1ShockTrauma7am', 'c1ShockTraumaM', 'c1ShockTraumaT', 'c1ShockTraumaN', true)}
      ${this.celdasTurno7Html(c, 'c1Topico7am', 'c1TopicoM', 'c1TopicoT', 'c1TopicoN', true)}
      ${this.celdasTurno7Html(c, 'c1Rotonda7am', 'c1RotondaM', 'c1RotondaT', 'c1RotondaN', true)}
      ${this.celdasTurno7Html(c, 'c1Aislados7am', 'c1AisladosM', 'c1AisladosT', 'c1AisladosN', true)}
      ${this.celdaCompValHtml(this.compNum(c, 'c1NumProcM'))}${this.celdaCompValHtml(this.compNum(c, 'c1NumProcT'))}${this.celdaCompValHtml(this.compNum(c, 'c1NumProcN'))}${this.celdaCompValHtml(this.fmt(this.c1NumProcTotalComp(c)))}
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaTriajeHeadersHtml(): string {
    return `<tr class="total-row">
      <td class="uuhh comp-label" rowspan="2">${ETIQUETA_TRIAJE}</td>
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td><td class="comp-hdr comp-hdr-total">TOTAL</td>
      <td colspan="${TRIAJE.OBS_E - TRIAJE.OBS_S + 1}" class="comp-hdr">OBSERVACIÓN</td>
      <td colspan="${COLS_PERSONAL}" class="comp-hdr">PERSONAL<br>PROGRAMADO</td>
    </tr>`;
  }

  private filaTriajeDataHtml(c: CirugiaReporteDia, f: FilaReporte, obs: string): string {
    return `<tr class="total-row comp-data-row">
      ${this.celdaCompValHtml(this.compNum(c, 'triaje7am'))}${this.celdaCompValHtml(this.compNum(c, 'triajeM'))}${this.celdaCompValHtml(this.compNum(c, 'triajeT'))}${this.celdaCompValHtml(this.compNum(c, 'triajeN'))}${this.celdaCompValHtml(this.fmt(this.triajeTotalComp(c)), 'comp-val-total')}
      <td colspan="${TRIAJE.OBS_E - TRIAJE.OBS_S + 1}" class="comp-obs">${this.escHtml(obs)}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaB02Html(f: FilaReporte, texto: string): string {
    return `<tr class="total-row">
      <td class="uuhh">${ETIQUETA_B02}</td>
      <td colspan="${COLS_ANTES_PERSONAL - 1}" class="ccee-text">${this.escHtml(texto)}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaB4HeadersHtml(suspObs: string, emrgObs: string): string {
    const obsSuspSpan = B4.SUSP_OBS_E - B4.SUSP_OBS_S + 1;
    const obsEmrgSpan = B4.EMRG_OBS_E - B4.EMRG_OBS_S + 1;
    return `<tr class="total-row">
      <td class="uuhh comp-label" rowspan="3">${ETIQUETA_B4}</td>
      <td colspan="4" class="comp-hdr">OPE. PROGRAMADAS</td>
      <td colspan="3" class="comp-hdr">OP. SUSP</td>
      <td colspan="3" class="comp-hdr">OP. EMRG</td>
      <td colspan="${obsSuspSpan}" class="comp-hdr">OBS. OP. SUSP</td>
      <td colspan="${obsEmrgSpan}" class="comp-hdr">OBS. OP. EMRG</td>
      <td rowspan="2" colspan="${COLS_PERSONAL}" class="comp-hdr">PERSONAL<br>PROGRAMADO</td>
    </tr>
    <tr class="total-row">
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td rowspan="2" colspan="${obsSuspSpan}" class="comp-obs">${this.escHtml(suspObs)}</td>
      <td rowspan="2" colspan="${obsEmrgSpan}" class="comp-obs">${this.escHtml(emrgObs)}</td>
    </tr>`;
  }

  private filaB4DataHtml(c: CirugiaReporteDia, f: FilaReporte): string {
    return `<tr class="total-row comp-data-row">
      ${this.celdaCompValHtml(this.compNum(c, 'b4OpeProgramadas7am'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpeProgramadasM'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpeProgramadasT'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpeProgramadasN'))}
      ${this.celdaCompValHtml(this.compNum(c, 'b4OpSuspM'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpSuspT'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpSuspN'))}
      ${this.celdaCompValHtml(this.compNum(c, 'b4OpEmrgM'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpEmrgT'))}${this.celdaCompValHtml(this.compNum(c, 'b4OpEmrgN'))}
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaUrpaHeadersHtml(): string {
    return `<tr class="total-row">
      <td class="uuhh comp-label" rowspan="2">${ETIQUETA_URPA}</td>
      <td class="comp-hdr">7am</td><td class="comp-hdr">M</td><td class="comp-hdr">T</td><td class="comp-hdr">N</td>
      <td colspan="${URPA.OBS_E - URPA.OBS_S + 1}" class="comp-hdr">OBSERVACIÓN</td>
      <td colspan="${COLS_PERSONAL}" class="comp-hdr">PERSONAL<br>PROGRAMADO</td>
    </tr>`;
  }

  private filaUrpaDataHtml(c: CirugiaReporteDia, f: FilaReporte, obs: string): string {
    return `<tr class="total-row comp-data-row">
      ${this.celdaCompValHtml(this.compNum(c, 'urpa7am'))}${this.celdaCompValHtml(this.compNum(c, 'urpaM'))}${this.celdaCompValHtml(this.compNum(c, 'urpaT'))}${this.celdaCompValHtml(this.compNum(c, 'urpaN'))}
      <td colspan="${URPA.OBS_E - URPA.OBS_S + 1}" class="comp-obs">${this.escHtml(obs)}</td>
      ${this.celdaPersonalHtml(f)}
    </tr>`;
  }

  private filaHtmlGenerica(f: FilaReporte, jefeMt: boolean): string {
    const pt: CeldaPacientesTotal = { am7: 0, M: f.pacientesTotal.M, T: f.pacientesTotal.T, N: f.pacientesTotal.N };
    const clone = { ...f, pacientesTotal: pt };
    if (jefeMt) {
      const cls = f.esTotal ? ' class="total-row"' : '';
      return `<tr${cls}>
        <td class="uuhh">${f.uuhh}</td>
        <td>${this.fmt(f.camasTropa)}</td><td>${this.fmt(f.camasCapacidad)}</td><td>${this.fmt(f.camasInoperativas)}</td>
        <td>${this.fmt(pt.M)}</td><td>${this.fmt(pt.T)}</td><td>${this.fmt(pt.N)}</td>
        ${this.celdaTurnoHtml(f.depI)}${this.celdaTurnoHtml(f.depII)}${this.celdaTurnoHtml(f.depIII)}${this.celdaTurnoHtml(f.depIV)}
        <td>${this.fmt(f.estadIngresos)}</td><td>${this.fmt(f.estadEgresosAlta)}</td><td>${this.fmt(f.estadEgresosFallecido)}</td>
        <td>${this.fmt(f.estadTraslados)}</td><td>${this.fmt(f.estadDefunciones)}</td><td>${this.fmt(f.estadLe)}</td>
        <td>${this.fmt(f.infTbc)}</td><td>${this.fmt(f.infHepatitis)}</td><td>${this.fmt(f.infHiv)}</td><td>${this.fmt(f.infLeishmania)}</td>
        <td>${this.fmt(f.infMalaria)}</td><td>${this.fmt(f.infDengue)}</td><td>${this.fmt(f.infCovid)}</td><td>${this.fmt(f.infIts)}</td>
        <td>${this.fmt(f.evLpp)}</td><td>${this.fmt(f.evFlebitis)}</td><td>${this.fmt(f.evCaidas)}</td><td>${this.fmt(f.evFugas)}</td><td>${this.fmt(f.evRams)}</td>
        <td>${this.fmt(f.viaInfusionContinua)}</td><td>${this.fmt(f.viaVenoclisis)}</td><td>${this.fmt(f.viaCentral)}</td><td>${this.fmt(f.viaCateterPort)}</td>
        <td>${this.fmt(f.riesgoLpp)}</td><td>${this.fmt(f.riesgoCaida)}</td><td>${this.fmt(f.riesgoOtros)}</td><td>${this.fmt(f.riesgoSuicidio)}</td>
        <td>${this.fmt(f.persEnfJefe.M)}</td><td>${this.fmt(f.persEnfJefe.T)}</td>
        ${this.celdaTurnoHtml(f.persEnfAsist)}${this.celdaTurnoHtml(f.persTcas)}
      </tr>`;
    }
    return this.filaHtml(clone);
  }

  private formatearFecha(fecha: string): string {
    const [y, m, d] = fecha.split('-');
    const meses = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ];
    const mes = meses[parseInt(m, 10) - 1] ?? m;
    return `${parseInt(d, 10)} DE ${mes} ${y}`;
  }

  private cssAnexosListas(): string {
    return `
    .pagina-anexos { page-break-before: always; padding-top: 4mm; }
    .seccion-anexo { margin-bottom: 8px; }
    .seccion-anexo h3 { font-size: 9px; margin: 6px 0 4px; text-align: left; font-weight: bold; }
    .turno-anexo h4 { font-size: 8px; margin: 4px 0 2px; font-weight: bold; text-align: left; }
    .tabla-anexo { width: 100%; border-collapse: collapse; margin-bottom: 4px; table-layout: auto; }
    .tabla-anexo th, .tabla-anexo td { border: 1px solid #000; padding: 2px 3px; font-size: 7px; vertical-align: middle; }
    .tabla-anexo th { background: #e8e8e8; text-align: center; font-weight: bold; }
    .tabla-anexo .text-left { text-align: left; }
    .tabla-anexo .celda-marca { text-align: center; }
    .sin-datos { font-size: 7px; font-style: italic; padding: 3px 0 6px 4px; }`;
  }

  private htmlAnexosListas(anexos: AnexosListasReporte, tituloArea: string): string {
    return `<div class="pagina-anexos">
  <h1>REGISTRO DIARIO DE SUPERVISIÓN DE ENFERMERÍA DEL HMC</h1>
  <h2>${tituloArea} — LISTAS COMPLEMENTARIAS</h2>
  <div class="fecha">FECHA: ${anexos.fechaTexto}</div>
  ${this.htmlSeccionPacientesAnexo(anexos)}
  ${this.htmlSeccionDemandaAnexo(anexos)}
  ${this.htmlSeccionMotivoAnexo(anexos)}
  ${this.htmlSeccionCoberturaAnexo(anexos)}
</div>`;
  }

  private turnoEtiquetaAnexo(turno: TurnoAnexoMedicina): string {
    const info = TURNOS_UNIDAD.find((t) => t.value === turno);
    return info ? `${info.label} — ${info.desc}` : turno;
  }

  private txtAnexo(v?: string | number | null): string {
    if (v === null || v === undefined || v === '') return '—';
    return this.escHtml(String(v));
  }

  private marcaAnexo(v?: boolean | null): string {
    return v ? 'X' : '—';
  }

  private motivoAnexoLabel(v?: string | null): string {
    return MOTIVOS_AUSENTISMO.find((m) => m.value === v)?.label ?? this.txtAnexo(v);
  }

  private bloquesPorTurnoAnexo<T>(
    tituloSeccion: string,
    datos: Record<TurnoAnexoListas, T[]>,
    renderTabla: (items: T[]) => string
  ): string {
    const turnosHtml = TURNOS_ANEXO_LISTAS.map((turno) => {
      const items = datos[turno] ?? [];
      return `<div class="turno-anexo">
        <h4>Turno ${this.turnoEtiquetaAnexo(turno)}</h4>
        ${items.length ? renderTabla(items) : '<div class="sin-datos">Sin registros para este turno.</div>'}
      </div>`;
    }).join('');
    return `<section class="seccion-anexo"><h3>${tituloSeccion}</h3>${turnosHtml}</section>`;
  }

  private htmlSeccionPacientesAnexo(anexos: AnexosListasReporte): string {
    return this.bloquesPorTurnoAnexo('PACIENTES REPORTADOS', anexos.pacientes, (items) => {
      const filas = items
        .map(
          (p, i) => `<tr>
        <td>${i + 1}</td>
        <td>${this.txtAnexo(p.uuhh)}</td>
        <td>${this.txtAnexo(p.cama)}</td>
        <td>${this.txtAnexo(p.fechaIngreso)}</td>
        <td class="celda-marca">${this.txtAnexo(p.grado)}</td>
        <td class="text-left">${this.txtAnexo(p.apellidosNombres)}</td>
        <td class="celda-marca">${this.txtAnexo(p.edad)}</td>
        <td class="text-left">${this.txtAnexo(p.diagnosticoMedico)}</td>
        <td class="text-left">${this.txtAnexo(p.observaciones)}</td>
      </tr>`
        )
        .join('');
      return `<table class="tabla-anexo">
        <thead><tr>
          <th>#</th><th>UUHH</th><th>CAMA</th><th>F.ING</th><th>GRADO</th>
          <th>APELLIDOS Y NOMBRES</th><th>EDAD</th><th>DIAGNÓSTICO MÉDICO</th><th>OBSERVACIONES</th>
        </tr></thead>
        <tbody>${filas}</tbody>
      </table>`;
    });
  }

  private htmlSeccionDemandaAnexo(anexos: AnexosListasReporte): string {
    return this.bloquesPorTurnoAnexo('RR HH DEMANDA O AUSENTISMO', anexos.demanda, (items) => {
      const filas = items
        .map(
          (p, i) => `<tr>
        <td>${i + 1}</td>
        <td>${this.txtAnexo(p.deFecha)}</td>
        <td>${this.txtAnexo(p.uh)}</td>
        <td>${this.txtAnexo(p.go)}</td>
        <td class="text-left">${this.txtAnexo(p.apellidosNombres)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.ct)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.ta)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.rs)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoM)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoT)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoN)}</td>
      </tr>`
        )
        .join('');
      return `<table class="tabla-anexo">
        <thead><tr>
          <th>#</th><th>DE FECHA</th><th>UH</th><th>GO</th><th>APELLIDOS Y NOMBRES</th>
          <th>CT</th><th>TA</th><th>RS</th><th>M</th><th>T</th><th>N</th>
        </tr></thead>
        <tbody>${filas}</tbody>
      </table>`;
    });
  }

  private htmlSeccionMotivoAnexo(anexos: AnexosListasReporte): string {
    return this.bloquesPorTurnoAnexo('MOTIVO DE AUSENTISMO', anexos.motivo, (items) => {
      const filas = items
        .map(
          (p, i) => `<tr>
        <td>${i + 1}</td>
        <td>${this.txtAnexo(p.uh)}</td>
        <td>${this.txtAnexo(p.go)}</td>
        <td class="text-left">${this.txtAnexo(p.apellidosNombres)}</td>
        <td>${this.motivoAnexoLabel(p.motivo)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoD)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoM)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoT)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.turnoN)}</td>
        <td>${this.txtAnexo(p.fechaAusencia)}</td>
      </tr>`
        )
        .join('');
      return `<table class="tabla-anexo">
        <thead><tr>
          <th>#</th><th>UH</th><th>GO</th><th>APELLIDOS Y NOMBRES</th><th>MOTIVO</th>
          <th>D</th><th>M</th><th>T</th><th>N</th><th>A FECHA</th>
        </tr></thead>
        <tbody>${filas}</tbody>
      </table>`;
    });
  }

  private htmlSeccionCoberturaAnexo(anexos: AnexosListasReporte): string {
    return this.bloquesPorTurnoAnexo('COBERTURA AUSENTISMO / SOBRE DEMANDA', anexos.cobertura, (items) => {
      const filas = items
        .map(
          (p, i) => `<tr>
        <td>${i + 1}</td>
        <td>${this.txtAnexo(p.uuhh)}</td>
        <td>${this.txtAnexo(p.go)}</td>
        <td class="text-left">${this.txtAnexo(p.apellidosNombres)}</td>
        <td>${this.txtAnexo(p.aUh)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.cubreM)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.cubreT)}</td>
        <td class="celda-marca">${this.marcaAnexo(p.cubreN)}</td>
      </tr>`
        )
        .join('');
      return `<table class="tabla-anexo">
        <thead><tr>
          <th>#</th><th>UUHH</th><th>GO</th><th>APELLIDOS Y NOMBRES</th><th>A UH</th><th>M</th><th>T</th><th>N</th>
        </tr></thead>
        <tbody>${filas}</tbody>
      </table>`;
    });
  }
}

/** @deprecated Use SupervisionReporteService */
export class MedicinaReporteService extends SupervisionReporteService {
  override imprimir(
    areaOrAcronimos: AreaSupervision | Acronimo[],
    acronimosOrRegistros?: Acronimo[] | RegistroSupervision[],
    registrosOrFecha?: RegistroSupervision[] | string,
    fecha?: string
  ): void {
    if (typeof areaOrAcronimos === 'string') {
      super.imprimir(
        areaOrAcronimos,
        acronimosOrRegistros as Acronimo[],
        registrosOrFecha as RegistroSupervision[],
        fecha!
      );
    } else {
      super.imprimir('MEDICINA', areaOrAcronimos, acronimosOrRegistros as RegistroSupervision[], registrosOrFecha as string);
    }
  }
}
