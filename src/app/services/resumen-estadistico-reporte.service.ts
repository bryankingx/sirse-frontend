import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx-js-style';
import {
  RESUMEN_ATENCIONES,
  RESUMEN_DEPENDENCIA,
  RESUMEN_INDICADORES,
  RESUMEN_MOVIMIENTO,
  ResumenCampo,
  ResumenEstadistico,
  ResumenInfectoFila,
} from '../model/resumen-estadistico';

const INFECTO_COLS: { key: keyof ResumenInfectoFila; label: string }[] = [
  { key: 'tbc', label: 'TBC' },
  { key: 'hepatitis', label: 'HEPATITIS' },
  { key: 'ets', label: 'ETS' },
  { key: 'hiv', label: 'HIV' },
  { key: 'leishmania', label: 'LEISHMANIA' },
  { key: 'malaria', label: 'MALARIA' },
  { key: 'dengue', label: 'DENGUE' },
  { key: 'covid', label: 'COVID' },
  { key: 'otros', label: 'OTROS' },
];

const COLS_TOP = 8;
const COLS_INFECTO = INFECTO_COLS.length * 2;

@Injectable({ providedIn: 'root' })
export class ResumenEstadisticoReporteService {
  imprimir(resumen: ResumenEstadistico): void {
    const html = this.htmlDocumento(resumen);
    const win = window.open('', '_blank', 'width=1400,height=900');
    if (!win) {
      alert('Permita ventanas emergentes para imprimir el reporte.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  exportarExcel(resumen: ResumenEstadistico): void {
    const wsData: (string | number)[][] = [];
    wsData.push(['RESUMEN ESTADÍSTICO FUENTE RONDAS DE SUPERVISIÓN MEDICINA Y CIRUGÍA']);
    wsData.push([this.subtitulo(resumen)]);
    wsData.push([]);

    const bloques: ResumenCampo[][] = [
      RESUMEN_MOVIMIENTO,
      RESUMEN_DEPENDENCIA,
      RESUMEN_ATENCIONES,
      RESUMEN_INDICADORES,
    ];
    const titulos = [
      'MOVIMIENTO DE PACIENTES',
      'GRADO DE DEPENDENCIA / RENDIMIENTO',
      'NÚMERO DE ATENCIONES',
      'INDICADORES',
    ];
    const maxFilas = Math.max(...bloques.map((b) => b.length));
    const headerRow = wsData.length;
    wsData.push(titulos.flatMap((t) => [t, '']));
    for (let i = 0; i < maxFilas; i++) {
      const row: (string | number)[] = [];
      for (let c = 0; c < 4; c++) {
        const campo = bloques[c][i];
        if (campo) {
          row.push(campo.label, this.fmt(resumen, campo.key));
        } else {
          row.push('', '');
        }
      }
      wsData.push(row);
    }

    wsData.push([]);
    const infectoTitleRow = wsData.length;
    wsData.push(['NÚMERO DE PACIENTES CON ENFERMEDADES INFECTOCONTAGIOSAS']);
    const infectoHdr1 = wsData.length;
    wsData.push(INFECTO_COLS.flatMap((c) => [c.label, '']));
    const infectoHdr2 = wsData.length;
    wsData.push(INFECTO_COLS.flatMap(() => ['UUHH', 'Nº']));

    const filasDatos = this.filasInfectoExport(resumen.infectos);
    const filaInicioDatos = wsData.length;
    for (const f of filasDatos) {
      wsData.push(
        INFECTO_COLS.flatMap((c) => {
          const n = f[c.key] as number;
          const uuhh = f.uuhh === 'TOTAL' ? 'TOTAL' : f.uuhh;
          return [uuhh, n === 0 ? '' : n];
        })
      );
    }

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const border = {
      top: { style: 'thin', color: { rgb: '000000' } },
      bottom: { style: 'thin', color: { rgb: '000000' } },
      left: { style: 'thin', color: { rgb: '000000' } },
      right: { style: 'thin', color: { rgb: '000000' } },
    };
    const hdrFill = { fgColor: { rgb: 'E8E8E8' } };
    const titleFill = { fgColor: { rgb: 'D9D9D9' } };

    this.styleCell(ws, 0, 0, {
      font: { bold: true, sz: 12 },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      fill: titleFill,
      border,
    });
    this.styleCell(ws, 1, 0, {
      font: { bold: true, sz: 10 },
      alignment: { horizontal: 'center' },
      border,
    });

    for (let c = 0; c < 8; c += 2) {
      this.styleCell(ws, headerRow, c, {
        font: { bold: true, sz: 9 },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        fill: hdrFill,
        border,
      });
      this.styleCell(ws, headerRow, c + 1, { fill: hdrFill, border });
    }

    for (let r = headerRow + 1; r <= headerRow + maxFilas; r++) {
      for (let c = 0; c < 8; c++) {
        const isLabel = c % 2 === 0;
        this.styleCell(ws, r, c, {
          font: { bold: isLabel, sz: 8 },
          alignment: { horizontal: isLabel ? 'left' : 'center', vertical: 'center', wrapText: true },
          border,
        });
      }
    }

    this.styleCell(ws, infectoTitleRow, 0, {
      font: { bold: true, sz: 10 },
      alignment: { horizontal: 'center' },
      fill: titleFill,
      border,
    });

    for (let c = 0; c < COLS_INFECTO; c++) {
      this.styleCell(ws, infectoHdr1, c, {
        font: { bold: true, sz: 8 },
        alignment: { horizontal: 'center', vertical: 'center' },
        fill: hdrFill,
        border,
      });
      this.styleCell(ws, infectoHdr2, c, {
        font: { bold: true, sz: 8 },
        alignment: { horizontal: 'center' },
        fill: hdrFill,
        border,
      });
    }

    for (let r = filaInicioDatos; r < filaInicioDatos + filasDatos.length; r++) {
      const isTotal = wsData[r]?.[0] === 'TOTAL';
      for (let c = 0; c < COLS_INFECTO; c++) {
        this.styleCell(ws, r, c, {
          font: { bold: isTotal, sz: 8 },
          alignment: { horizontal: 'center', vertical: 'middle' },
          fill: isTotal ? titleFill : undefined,
          border,
        });
      }
    }

    ws['!cols'] = [
      { wch: 22 }, { wch: 8 },
      { wch: 24 }, { wch: 8 },
      { wch: 22 }, { wch: 8 },
      { wch: 22 }, { wch: 8 },
      ...INFECTO_COLS.flatMap(() => [{ wch: 8 }, { wch: 5 }]),
    ];

    const merges: XLSX.Range[] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: COLS_TOP - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: COLS_TOP - 1 } },
      { s: { r: headerRow, c: 0 }, e: { r: headerRow, c: 1 } },
      { s: { r: headerRow, c: 2 }, e: { r: headerRow, c: 3 } },
      { s: { r: headerRow, c: 4 }, e: { r: headerRow, c: 5 } },
      { s: { r: headerRow, c: 6 }, e: { r: headerRow, c: 7 } },
      { s: { r: infectoTitleRow, c: 0 }, e: { r: infectoTitleRow, c: Math.max(COLS_TOP, COLS_INFECTO) - 1 } },
    ];
    for (let i = 0; i < INFECTO_COLS.length; i++) {
      merges.push({
        s: { r: infectoHdr1, c: i * 2 },
        e: { r: infectoHdr1, c: i * 2 + 1 },
      });
    }
    ws['!merges'] = merges;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Resumen');
    XLSX.writeFile(wb, `Resumen_Estadistico_7am_${resumen.fechaDesde}_${resumen.fechaHasta}.xlsx`);
  }

  private htmlDocumento(r: ResumenEstadistico): string {
    const bloques = [
      { titulo: 'MOVIMIENTO DE PACIENTES', campos: RESUMEN_MOVIMIENTO },
      { titulo: 'GRADO DE DEPENDENCIA / RENDIMIENTO', campos: RESUMEN_DEPENDENCIA },
      { titulo: 'NÚMERO DE ATENCIONES', campos: RESUMEN_ATENCIONES },
      { titulo: 'INDICADORES', campos: RESUMEN_INDICADORES },
    ];
    const maxFilas = Math.max(...bloques.map((b) => b.campos.length));
    const filasTop = Array.from({ length: maxFilas }, (_, i) => {
      const celdas = bloques
        .map((b) => {
          const c = b.campos[i];
          if (!c) return `<td class="lbl empty"></td><td class="val empty"></td>`;
          return `<td class="lbl">${this.esc(c.label)}</td><td class="val">${this.fmt(r, c.key)}</td>`;
        })
        .join('');
      return `<tr>${celdas}</tr>`;
    }).join('');

    const hdrInfecto1 = INFECTO_COLS.map((c) => `<th colspan="2">${c.label}</th>`).join('');
    const hdrInfecto2 = INFECTO_COLS.map(() => `<th>UUHH</th><th>Nº</th>`).join('');
    const filasInfecto = this.filasInfectoExport(r.infectos)
      .map((f) => {
        const celdas = INFECTO_COLS.map((c) => {
          const n = f[c.key] as number;
          const uuhh = f.uuhh === 'TOTAL' ? 'TOTAL' : f.uuhh;
          return `<td>${this.esc(uuhh)}</td><td>${n === 0 ? '' : n}</td>`;
        }).join('');
        const cls = f.uuhh === 'TOTAL' ? ' class="fila-total"' : '';
        return `<tr${cls}>${celdas}</tr>`;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <title>Resumen Estadístico ${r.fechaDesde}</title>
  <style>
    @page { size: landscape; margin: 8mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 8px; margin: 0; color: #000; }
    h1 { font-size: 12px; text-align: center; margin: 0 0 4px; font-weight: bold; letter-spacing: 0.3px; }
    .subtitulo { text-align: center; font-size: 9px; font-weight: bold; margin-bottom: 8px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #000; padding: 3px 4px; vertical-align: middle; }
    .grid-top { table-layout: fixed; margin-bottom: 10px; }
    .grid-top th { background: #d9d9d9; font-size: 8px; font-weight: bold; text-align: center; padding: 4px; }
    .grid-top .lbl { font-size: 7.5px; text-align: left; width: 72%; font-weight: 600; }
    .grid-top .val { font-size: 8px; text-align: center; width: 28%; font-weight: bold; }
    .grid-top .empty { border-color: #ccc; }
    .infecto-titulo { font-size: 9px; font-weight: bold; text-align: center; margin: 8px 0 4px; }
    .infecto-tabla th { background: #e8e8e8; font-size: 7px; text-align: center; font-weight: bold; }
    .infecto-tabla td { font-size: 7px; text-align: center; }
    .fila-total { background: #f0f0f0; font-weight: bold; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <h1>RESUMEN ESTADÍSTICO FUENTE RONDAS DE SUPERVISIÓN MEDICINA Y CIRUGÍA</h1>
  <div class="subtitulo">${this.subtitulo(r)}</div>
  <table class="grid-top">
    <thead>
      <tr>
        ${bloques.map((b) => `<th colspan="2">${b.titulo}</th>`).join('')}
      </tr>
    </thead>
    <tbody>${filasTop}</tbody>
  </table>
  <div class="infecto-titulo">NÚMERO DE PACIENTES CON ENFERMEDADES INFECTOCONTAGIOSAS</div>
  <table class="infecto-tabla">
    <thead>
      <tr>${hdrInfecto1}</tr>
      <tr>${hdrInfecto2}</tr>
    </thead>
    <tbody>${filasInfecto}</tbody>
  </table>
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;
  }

  private filasInfectoExport(infectos: ResumenInfectoFila[]): ResumenInfectoFila[] {
    const datos = infectos.filter((f) => f.uuhh !== 'TOTAL');
    const total = infectos.find((f) => f.uuhh === 'TOTAL');
    const filas: ResumenInfectoFila[] = [...datos];
    const minFilas = 10;
    while (filas.length < minFilas) {
      filas.push({
        uuhh: '',
        tbc: 0,
        hepatitis: 0,
        ets: 0,
        hiv: 0,
        leishmania: 0,
        malaria: 0,
        dengue: 0,
        covid: 0,
        otros: 0,
      });
    }
    if (total) filas.push(total);
    return filas;
  }

  private subtitulo(r: ResumenEstadistico): string {
    const turno = r.turno === '7' ? '7am (00:00 – 07:00)' : `Turno ${r.turno}`;
    if (r.fechaDesde === r.fechaHasta) {
      return `${turno} · Fecha ${this.formatearFecha(r.fechaDesde)}`;
    }
    return `${turno} · Del ${this.formatearFecha(r.fechaDesde)} al ${this.formatearFecha(r.fechaHasta)}`;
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

  private fmt(resumen: ResumenEstadistico, key: keyof ResumenEstadistico): string | number {
    const v = resumen[key];
    if (typeof v !== 'number' || v === 0) return '';
    return v;
  }

  private esc(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private styleCell(ws: XLSX.WorkSheet, r: number, c: number, style: XLSX.CellObject['s']): void {
    const addr = XLSX.utils.encode_cell({ r, c });
    if (!ws[addr]) ws[addr] = { t: 's', v: '' };
    ws[addr].s = style;
  }
}
