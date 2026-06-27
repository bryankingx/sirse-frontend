import { Component, EventEmitter, OnInit, Output, signal } from '@angular/core';
import { MaterialModule } from '../../material/material.module';
import {
  RESUMEN_ATENCIONES,
  RESUMEN_DEPENDENCIA,
  RESUMEN_INDICADORES,
  RESUMEN_MOVIMIENTO,
  ResumenEstadistico,
  ResumenInfectoFila,
} from '../../model/resumen-estadistico';
import { TURNO_7AM } from '../../model/registro-supervision';
import { ResumenEstadisticoService } from '../../services/resumen-estadistico.service';
import { ResumenEstadisticoReporteService } from '../../services/resumen-estadistico-reporte.service';

type InfectoMetricaKey = Exclude<keyof ResumenInfectoFila, 'uuhh'>;

@Component({
  selector: 'app-resumen-estadistico-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './resumen-estadistico-form.component.html',
  styleUrls: ['./resumen-estadistico-form.component.css'],
})
export class ResumenEstadisticoFormComponent implements OnInit {
  @Output() volver = new EventEmitter<void>();

  movimiento = RESUMEN_MOVIMIENTO;
  dependencia = RESUMEN_DEPENDENCIA;
  atenciones = RESUMEN_ATENCIONES;
  indicadores = RESUMEN_INDICADORES;

  fechaDesde = signal(this.hoy());
  fechaHasta = signal(this.hoy());
  cargando = signal(false);
  resumen = signal<ResumenEstadistico | null>(null);

  infectoColumnas: { key: InfectoMetricaKey; label: string }[] = [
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

  constructor(
    private service: ResumenEstadisticoService,
    private reporteService: ResumenEstadisticoReporteService
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cambiarDesde(ev: Event): void {
    this.fechaDesde.set((ev.target as HTMLInputElement).value);
  }

  cambiarHasta(ev: Event): void {
    this.fechaHasta.set((ev.target as HTMLInputElement).value);
  }

  aplicarFiltros(): void {
    this.cargar();
  }

  presetHoy(): void {
    const h = this.hoy();
    this.fechaDesde.set(h);
    this.fechaHasta.set(h);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.service.obtener(this.fechaDesde(), this.fechaHasta(), TURNO_7AM).subscribe({
      next: (data) => {
        this.resumen.set(data);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  imprimirPdf(): void {
    const r = this.resumen();
    if (!r) return;
    this.reporteService.imprimir(r);
  }

  exportarExcel(): void {
    const r = this.resumen();
    if (!r) return;
    this.reporteService.exportarExcel(r);
  }

  valor(key: keyof ResumenEstadistico): number {
    const r = this.resumen();
    if (!r) return 0;
    const v = r[key];
    return typeof v === 'number' ? v : 0;
  }

  mostrar(n: number): string {
    return n === 0 ? '' : String(n);
  }

  filasInfectos() {
    return this.resumen()?.infectos ?? [];
  }

  turnoLabel(): string {
    return '7am (00:00 – 07:00)';
  }

  private hoy(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
