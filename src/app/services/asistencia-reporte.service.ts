import { Injectable } from '@angular/core';
import { Acronimo } from '../model/acronimo';
import {
  CATEGORIAS_ASISTENCIA,
  RegistroAsistencia,
} from '../model/registro-asistencia';
import { TurnoSupervision } from '../model/registro-supervision';

interface CeldaTurno {
  M: number;
  T: number;
  N: number;
}

interface FilaAsistencia {
  etiqueta: string;
  esSeccion?: boolean;
  esTotal?: boolean;
  categorias: CeldaTurno[];
}

const TURNOS: TurnoSupervision[] = ['M', 'T', 'N'];

@Injectable({ providedIn: 'root' })
export class AsistenciaReporteService {
  imprimir(acronimos: Acronimo[], registros: RegistroAsistencia[], fecha: string): void {
    const filas = this.construirFilas(acronimos, registros);
    const filasHtml = filas.map((f) => this.filaHtml(f)).join('');
    const fechaTexto = this.formatearFecha(fecha);
    const theadCats = CATEGORIAS_ASISTENCIA.map(
      (c) => `<th colspan="3">${c.labelCorto}</th>`
    ).join('');
    const theadTurnos = CATEGORIAS_ASISTENCIA.map(
      () => `<th>M</th><th>T</th><th>N</th>`
    ).join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <title>Reporte Asistencia ${fecha}</title>
  <style>
    @page { size: landscape; margin: 8mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 7px; margin: 0; color: #000; }
    h1 { font-size: 11px; text-align: center; margin: 0 0 2px; letter-spacing: 0.5px; }
    h2 { font-size: 10px; text-align: center; margin: 0 0 4px; }
    .fecha { text-align: center; font-size: 9px; font-weight: bold; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #000; padding: 2px 1px; text-align: center; vertical-align: middle; word-wrap: break-word; }
    th { background: #e8e8e8; font-size: 6px; font-weight: bold; line-height: 1.2; }
    .grupo { font-weight: bold; text-align: left; padding-left: 4px; font-size: 6.5px; }
    .seccion { background: #d9d9d9; font-weight: bold; text-align: left; padding-left: 4px; font-size: 7px; }
    .subtotal { background: #f0f0f0; font-weight: bold; }
    .total-gen { background: #c8c8c8; font-weight: bold; }
    .grp { background: #d9d9d9; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <h1>REGISTRO DIARIO DE ASISTENCIA DE ENFERMERÍA DEL HMC</h1>
  <h2>ASISTENCIA</h2>
  <div class="fecha">FECHA ${fechaTexto}</div>
  <table>
    <thead>
      <tr>
        <th rowspan="2">GRUPOS OCUPACIONALES</th>
        ${theadCats}
      </tr>
      <tr>
        ${theadTurnos}
      </tr>
    </thead>
    <tbody>${filasHtml}</tbody>
  </table>
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1400,height=800');
    if (!win) {
      alert('Permita ventanas emergentes para imprimir el reporte.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  private val(n?: number | null): number {
    return n ?? 0;
  }

  private registro(
    registros: RegistroAsistencia[],
    acronimoId: number,
    turno: TurnoSupervision
  ): RegistroAsistencia | undefined {
    return registros.find((r) => r.acronimoId === acronimoId && r.turno === turno);
  }

  private celdaCategoria(
    registros: RegistroAsistencia[],
    acronimoId: number,
    campo: keyof RegistroAsistencia
  ): CeldaTurno {
    return {
      M: this.val(this.registro(registros, acronimoId, 'M')?.[campo] as number),
      T: this.val(this.registro(registros, acronimoId, 'T')?.[campo] as number),
      N: this.val(this.registro(registros, acronimoId, 'N')?.[campo] as number),
    };
  }

  private sumCeldas(a: CeldaTurno, b: CeldaTurno): CeldaTurno {
    return { M: a.M + b.M, T: a.T + b.T, N: a.N + b.N };
  }

  private filaGrupo(
    registros: RegistroAsistencia[],
    acronimoId: number,
    tipo: 'enf' | 'tca'
  ): CeldaTurno[] {
    return CATEGORIAS_ASISTENCIA.map((c) => {
      const campo = tipo === 'enf' ? c.key : c.tcaKey;
      return this.celdaCategoria(registros, acronimoId, campo);
    });
  }

  private sumarFilasCat(filas: CeldaTurno[][]): CeldaTurno[] {
    const n = CATEGORIAS_ASISTENCIA.length;
    const result: CeldaTurno[] = Array.from({ length: n }, () => ({ M: 0, T: 0, N: 0 }));
    for (const fila of filas) {
      for (let i = 0; i < n; i++) {
        result[i] = this.sumCeldas(result[i], fila[i]);
      }
    }
    return result;
  }

  private construirFilas(acronimos: Acronimo[], registros: RegistroAsistencia[]): FilaAsistencia[] {
    const filas: FilaAsistencia[] = [];
    const subTotales: CeldaTurno[][] = [];

    for (const a of acronimos) {
      const enf = this.filaGrupo(registros, a.id, 'enf');
      const tca = this.filaGrupo(registros, a.id, 'tca');
      const sub = this.sumarFilasCat([enf, tca]);
      subTotales.push(sub);

      filas.push({ etiqueta: a.uuhh, esSeccion: true, categorias: [] });
      filas.push({ etiqueta: 'ENFERMERAS', categorias: enf });
      filas.push({ etiqueta: 'TÉCNICAS', categorias: tca });
      filas.push({ etiqueta: 'SUB TOTAL', categorias: sub });
    }

    if (subTotales.length) {
      filas.push({
        etiqueta: 'TOTAL GENERAL',
        esTotal: true,
        categorias: this.sumarFilasCat(subTotales),
      });
    }

    return filas;
  }

  private fmt(n: number): string {
    return n === 0 ? '' : String(n);
  }

  private celdaTurnoHtml(c: CeldaTurno): string {
    return `<td>${this.fmt(c.M)}</td><td>${this.fmt(c.T)}</td><td>${this.fmt(c.N)}</td>`;
  }

  private filaHtml(f: FilaAsistencia): string {
    if (f.esSeccion) {
      const cols = CATEGORIAS_ASISTENCIA.length * 3 + 1;
      return `<tr><td class="seccion" colspan="${cols}">${f.etiqueta}</td></tr>`;
    }
    const cls = f.esTotal ? ' class="total-gen"' : f.etiqueta === 'SUB TOTAL' ? ' class="subtotal"' : '';
    const cells = f.categorias.map((c) => this.celdaTurnoHtml(c)).join('');
    return `<tr${cls}><td class="grupo">${f.etiqueta}</td>${cells}</tr>`;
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
}
