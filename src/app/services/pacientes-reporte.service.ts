import { Injectable } from '@angular/core';
import { PacienteReportado } from '../model/paciente-reportado';
import { TurnoSupervision, TURNOS_UNIDAD_GRID } from '../model/registro-supervision';

const TURNOS: TurnoSupervision[] = TURNOS_UNIDAD_GRID;
const TURNO_LABEL: Record<TurnoSupervision, string> = {
  M: 'MAÑANA',
  T: 'TARDE',
  N: 'NOCHE',
  '7': '7AM',
};

@Injectable({ providedIn: 'root' })
export class PacientesReporteService {
  imprimir(pacientes: PacienteReportado[], fecha: string): void {
    const fechaTexto = this.formatearFecha(fecha);
    const secciones = TURNOS.map((t) => this.seccionTurno(t, pacientes)).join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <title>Pacientes Reportados ${fecha}</title>
  <style>
    @page { size: landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 9px; margin: 0; color: #000; }
    h1 { font-size: 13px; text-align: center; margin: 0 0 4px; font-weight: bold; letter-spacing: 1px; }
    .fecha { text-align: center; font-size: 10px; font-weight: bold; margin-bottom: 10px; }
    .turno-title { font-size: 11px; font-weight: bold; margin: 14px 0 6px; text-align: center; background: #e8e8e8; padding: 4px; border: 1px solid #000; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-bottom: 8px; }
    th, td { border: 1px solid #000; padding: 3px 4px; vertical-align: middle; word-wrap: break-word; }
    th { background: #f0f0f0; font-size: 8px; font-weight: bold; text-align: center; }
    td { font-size: 8px; }
    .col-num { width: 24px; text-align: center; }
    .col-uuhh { width: 56px; }
    .col-cama { width: 36px; text-align: center; }
    .col-fing { width: 68px; text-align: center; }
    .col-gd { width: 28px; text-align: center; }
    .col-edad { width: 32px; text-align: center; }
    .empty-row td { height: 18px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <h1>PACIENTES REPORTADOS</h1>
  <div class="fecha">FECHA ${fechaTexto}</div>
  ${secciones}
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1200,height=800');
    if (!win) {
      alert('Permita ventanas emergentes para imprimir el reporte.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  private seccionTurno(turno: TurnoSupervision, pacientes: PacienteReportado[]): string {
    const lista = pacientes.filter((p) => p.turno === turno);
    const minFilas = 20;
    const filasData = lista.map((p, i) => this.filaHtml(p, i + 1)).join('');
    const vacias = Math.max(0, minFilas - lista.length);
    const filasVacias = Array.from({ length: vacias }, () =>
      `<tr class="empty-row"><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
    ).join('');

    return `
  <div class="turno-title">TURNO ${turno === '7' ? '7AM' : turno} — ${TURNO_LABEL[turno]}</div>
  <table>
    <thead>
      <tr>
        <th class="col-num">#</th>
        <th class="col-uuhh">UUHH</th>
        <th class="col-cama">CAMA</th>
        <th class="col-fing">F.ING</th>
        <th class="col-gd">GD</th>
        <th>APELLIDOS Y NOMBRES</th>
        <th class="col-edad">EDAD</th>
        <th>DIAGNÓSTICO MÉDICO</th>
        <th>OBSERVACIONES</th>
      </tr>
    </thead>
    <tbody>${filasData}${filasVacias}</tbody>
  </table>`;
  }

  private filaHtml(p: PacienteReportado, num: number): string {
    const esc = (s?: string | null) =>
      (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fing = p.fechaIngreso ? this.fmtFecha(p.fechaIngreso) : '';
    return `<tr>
      <td class="col-num">${num}</td>
      <td>${esc(p.uuhh)}</td>
      <td class="col-cama">${esc(p.cama)}</td>
      <td class="col-fing">${fing}</td>
      <td class="col-gd">${esc(p.grado)}</td>
      <td>${esc(p.apellidosNombres)}</td>
      <td class="col-edad">${p.edad ?? ''}</td>
      <td>${esc(p.diagnosticoMedico)}</td>
      <td>${esc(p.observaciones)}</td>
    </tr>`;
  }

  private fmtFecha(fecha: string): string {
    const [y, m, d] = fecha.split('-');
    return `${d}/${m}/${y}`;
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
