import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { MaterialModule } from '../../material/material.module';
import { Acronimo, acronimosVisiblesEnArea } from '../../model/acronimo';
import { CirugiaReporteDia } from '../../model/cirugia-reporte-dia';
import { ComplementarioMedicina } from '../../model/complementario-medicina';
import { PacienteReportado, AreaPacientesReportados } from '../../model/paciente-reportado';
import { RegistroAsistencia } from '../../model/registro-asistencia';
import {
  AREAS_SUPERVISION,
  AreaSupervision,
  ModuloSupervisionKey,
  RegistroSupervision,
  TURNOS_UNIDAD,
  TURNOS_UNIDAD_GRID,
  TurnoSupervision,
  esTurnoSupervision,
  etiquetaTurnoPill,
  filtrarTurnosSupervision,
  normalizarTurnoSupervision,
} from '../../model/registro-supervision';
import { AcronimoService } from '../../services/acronimo.service';
import { CirugiaReporteDiaService } from '../../services/cirugia-reporte-dia.service';
import { ComplementarioMedicinaService } from '../../services/complementario-medicina.service';
import { ListaMedicinaExtraService } from '../../services/lista-medicina-extra.service';
import { AreaExtraSupervision, CoberturaAusentismoItem, ListaMedicinaModulo, MotivoAusentismoItem, RrhhDemandaItem } from '../../model/lista-medicina-extra';
import { AsistenciaReporteService } from '../../services/asistencia-reporte.service';
import {
  AnexosListasReporte,
  SupervisionReporteService,
  TURNOS_ANEXO_LISTAS,
  TurnoAnexoListas,
} from '../../services/medicina-reporte.service';
import { PacienteReportadoService } from '../../services/paciente-reportado.service';
import { RegistroAsistenciaService } from '../../services/registro-asistencia.service';
import { RegistroSupervisionService } from '../../services/registro-supervision.service';
import { AsistenciaFormComponent } from './asistencia-form.component';
import { AsistenciaMatrizFormComponent } from './asistencia-matriz-form.component';
import { ResumenEstadisticoFormComponent } from './resumen-estadistico-form.component';
import { ComplementariosFormComponent } from './complementarios-form.component';
import { MedicinaFormComponent } from './medicina-form.component';
import { PacientesFormComponent } from './pacientes-form.component';
import { ListaMedicinaExtraFormComponent } from './lista-medicina-extra-form.component';
import { CirugiaReporteFormComponent } from './cirugia-reporte-form.component';

type Vista =
  | 'areas'
  | 'acronimos'
  | 'formulario'
  | 'complementarios'
  | 'pacientes'
  | 'motivo_ausentismo'
  | 'rrhh_demanda'
  | 'cobertura_ausentismo'
  | 'asistencia_matriz'
  | 'resumen_estadistico'
  | 'proximamente';

@Component({
  selector: 'app-registro-supervision',
  standalone: true,
  imports: [
    MaterialModule,
    MedicinaFormComponent,
    AsistenciaFormComponent,
    AsistenciaMatrizFormComponent,
    ResumenEstadisticoFormComponent,
    PacientesFormComponent,
    ComplementariosFormComponent,
    ListaMedicinaExtraFormComponent,
    CirugiaReporteFormComponent,
  ],
  templateUrl: './registro-supervision.component.html',
  styleUrls: ['./registro-supervision.component.css'],
})
export class RegistroSupervisionComponent implements OnInit {
  areas = AREAS_SUPERVISION;
  turnosInfo = TURNOS_UNIDAD;
  turnos: TurnoSupervision[] = TURNOS_UNIDAD_GRID;
  etiquetaTurnoPill = etiquetaTurnoPill;
  vista = signal<Vista>('areas');
  areaSeleccionada = signal<ModuloSupervisionKey | null>(null);
  acronimoSeleccionado = signal<Acronimo | null>(null);
  acronimos = signal<Acronimo[]>([]);
  acronimosGrid = computed(() =>
    acronimosVisiblesEnArea(this.areaSeleccionada(), this.acronimos())
  );
  registrosDelDia = signal<RegistroSupervision[]>([]);
  registrosAsistenciaDelDia = signal<RegistroAsistencia[]>([]);
  complementarioDelDia = signal<ComplementarioMedicina | null>(null);
  cirugiaReporteDelDia = signal<CirugiaReporteDia | null>(null);
  pacientesMedicinaDelDia = signal<PacienteReportado[]>([]);
  pacientesCirugiaDelDia = signal<PacienteReportado[]>([]);
  pacientesAreaVista = signal<AreaPacientesReportados>('MEDICINA');
  turnosMotivoAusentismo = signal<Set<TurnoSupervision>>(new Set());
  turnosRrhhDemanda = signal<Set<TurnoSupervision>>(new Set());
  turnosCoberturaAusentismo = signal<Set<TurnoSupervision>>(new Set());
  turnosMotivoAusentismoCirugia = signal<Set<TurnoSupervision>>(new Set());
  turnosRrhhDemandaCirugia = signal<Set<TurnoSupervision>>(new Set());
  turnosCoberturaAusentismoCirugia = signal<Set<TurnoSupervision>>(new Set());
  extraAreaVista = signal<AreaExtraSupervision>('MEDICINA');
  fechaReporte = signal(this.fechaLocal());
  turnoInicialFormulario = signal<TurnoSupervision | null>(null);
  enfocarInfectosFormulario = signal(false);
  cargandoAcronimos = signal(false);
  cargandoRegistros = signal(false);

  constructor(
    private route: ActivatedRoute,
    private acronimoService: AcronimoService,
    private registroService: RegistroSupervisionService,
    private asistenciaService: RegistroAsistenciaService,
    private pacienteService: PacienteReportadoService,
    private reporteService: SupervisionReporteService,
    private asistenciaReporteService: AsistenciaReporteService,
    private complementarioService: ComplementarioMedicinaService,
    private cirugiaReporteService: CirugiaReporteDiaService,
    private listaExtraService: ListaMedicinaExtraService
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const area = params.get('area');
      const acronimoId = params.get('acronimoId');
      const turno = params.get('turno');
      const fecha = params.get('fecha');
      if (!area || !acronimoId || !turno || !fecha) return;
      if (!normalizarTurnoSupervision(turno)) return;
      this.navegarDesdeNotificacion({
        area: area as ModuloSupervisionKey,
        acronimoId: Number(acronimoId),
        turno: normalizarTurnoSupervision(turno)!,
        fecha,
        enfocarInfectos: params.get('seccion') === 'infectos',
      });
    });
  }

  private navegarDesdeNotificacion(ctx: {
    area: ModuloSupervisionKey;
    acronimoId: number;
    turno: TurnoSupervision;
    fecha: string;
    enfocarInfectos: boolean;
  }): void {
    if (ctx.area !== 'MEDICINA' && ctx.area !== 'CIRUGIA') return;

    this.fechaReporte.set(ctx.fecha);
    this.turnoInicialFormulario.set(ctx.turno);
    this.enfocarInfectosFormulario.set(ctx.enfocarInfectos);
    this.areaSeleccionada.set(ctx.area);
    this.cargandoAcronimos.set(true);

    this.acronimoService.listar(ctx.area).subscribe({
      next: (data) => {
        this.acronimos.set(data);
        const acronimo = data.find((a) => a.id === ctx.acronimoId) ?? null;
        if (acronimo) {
          this.acronimoSeleccionado.set(acronimo);
          this.vista.set('formulario');
        } else {
          this.acronimoSeleccionado.set(null);
          this.vista.set('acronimos');
        }
        this.cargandoAcronimos.set(false);
        this.cargarRegistrosDelDia();
      },
      error: () => this.cargandoAcronimos.set(false),
    });
  }

  esAsistencia(): boolean {
    return this.areaSeleccionada() === 'ASISTENCIA';
  }

  esMedicina(): boolean {
    return this.areaSeleccionada() === 'MEDICINA';
  }

  esCirugia(): boolean {
    return this.areaSeleccionada() === 'CIRUGIA';
  }

  areaMedicinaOCirugia(): AreaSupervision {
    return this.areaSeleccionada() === 'CIRUGIA' ? 'CIRUGIA' : 'MEDICINA';
  }

  seleccionarArea(area: (typeof AREAS_SUPERVISION)[number]): void {
    this.areaSeleccionada.set(area.key);
    if (area.key === 'RESUMEN_ESTADISTICO') {
      this.vista.set('resumen_estadistico');
      return;
    }
    if (!area.habilitada) {
      this.vista.set('proximamente');
      return;
    }
    this.cargarAcronimos(area.key as AreaSupervision);
  }

  private cargarAcronimos(tipo: AreaSupervision): void {
    this.cargandoAcronimos.set(true);
    this.acronimoService.listar(tipo).subscribe({
      next: (data) => {
        this.acronimos.set(data);
        this.cargandoAcronimos.set(false);
        if (tipo === 'ASISTENCIA') {
          this.vista.set('asistencia_matriz');
        } else {
          this.vista.set('acronimos');
        }
        this.cargarRegistrosDelDia();
      },
      error: () => this.cargandoAcronimos.set(false),
    });
  }

  cargarRegistrosDelDia(): void {
    const area = this.areaSeleccionada();
    if (!area || area === 'RESUMEN_ESTADISTICO') return;
    this.cargandoRegistros.set(true);

    if (area === 'ASISTENCIA') {
      this.asistenciaService.listar(this.fechaReporte()).subscribe({
        next: (data) => {
          this.registrosAsistenciaDelDia.set(data);
          this.cargandoRegistros.set(false);
        },
        error: () => this.cargandoRegistros.set(false),
      });
      return;
    }

    this.registroService.listar(this.fechaReporte(), area).subscribe({
      next: (data) => {
        this.registrosDelDia.set(data);
        this.cargandoRegistros.set(false);
      },
      error: () => this.cargandoRegistros.set(false),
    });

    if (area === 'MEDICINA') {
      this.complementarioService.buscar(this.fechaReporte()).subscribe({
        next: (data) => this.complementarioDelDia.set(data),
        error: () => this.complementarioDelDia.set(null),
      });
      this.pacienteService.listar(this.fechaReporte(), 'MEDICINA').subscribe({
        next: (data) =>
          this.pacientesMedicinaDelDia.set(data.filter((p) => esTurnoSupervision(p.turno))),
        error: () => this.pacientesMedicinaDelDia.set([]),
      });
      this.cargarTurnosExtra('motivo', this.turnosMotivoAusentismo, 'MEDICINA');
      this.cargarTurnosExtra('demanda', this.turnosRrhhDemanda, 'MEDICINA');
      this.cargarTurnosExtra('cobertura', this.turnosCoberturaAusentismo, 'MEDICINA');
    }

    if (area === 'CIRUGIA') {
      this.cirugiaReporteService.buscar(this.fechaReporte()).subscribe({
        next: (data) => this.cirugiaReporteDelDia.set(data),
        error: () => this.cirugiaReporteDelDia.set(null),
      });
      this.pacienteService.listar(this.fechaReporte(), 'CIRUGIA').subscribe({
        next: (data) =>
          this.pacientesCirugiaDelDia.set(data.filter((p) => esTurnoSupervision(p.turno))),
        error: () => this.pacientesCirugiaDelDia.set([]),
      });
      this.cargarTurnosExtra('motivo', this.turnosMotivoAusentismoCirugia, 'CIRUGIA');
      this.cargarTurnosExtra('demanda', this.turnosRrhhDemandaCirugia, 'CIRUGIA');
      this.cargarTurnosExtra('cobertura', this.turnosCoberturaAusentismoCirugia, 'CIRUGIA');
    }
  }

  private cargarTurnosExtra(
    modulo: ListaMedicinaModulo,
    target: { set: (v: Set<TurnoSupervision>) => void },
    area: AreaExtraSupervision
  ): void {
    this.listaExtraService.turnosConDatos(modulo, this.fechaReporte(), area).subscribe({
      next: (lista) => {
        const turnos = filtrarTurnosSupervision(lista);
        target.set(new Set(turnos));
      },
      error: () => target.set(new Set()),
    });
  }

  extraTurnoRegistrado(target: Set<TurnoSupervision>, turno: TurnoSupervision): boolean {
    return target.has(turno);
  }

  turnosExtra(
    modulo: 'motivo' | 'demanda' | 'cobertura',
    area: AreaExtraSupervision
  ): Set<TurnoSupervision> {
    if (area === 'CIRUGIA') {
      if (modulo === 'motivo') return this.turnosMotivoAusentismoCirugia();
      if (modulo === 'demanda') return this.turnosRrhhDemandaCirugia();
      return this.turnosCoberturaAusentismoCirugia();
    }
    if (modulo === 'motivo') return this.turnosMotivoAusentismo();
    if (modulo === 'demanda') return this.turnosRrhhDemanda();
    return this.turnosCoberturaAusentismo();
  }

  private areaExtraActual(): AreaExtraSupervision {
    return this.esCirugia() ? 'CIRUGIA' : 'MEDICINA';
  }

  cambiarFecha(ev: Event): void {
    this.fechaReporte.set((ev.target as HTMLInputElement).value);
    this.cargarRegistrosDelDia();
  }

  onFechaFormulario(nueva: string): void {
    this.fechaReporte.set(nueva);
    this.cargarRegistrosDelDia();
  }

  turnoRegistrado(acronimoId: number, turno: TurnoSupervision): boolean {
    if (this.esAsistencia()) {
      return this.registrosAsistenciaDelDia().some(
        (r) => r.acronimoId === acronimoId && r.turno === turno
      );
    }
    return this.registrosDelDia().some(
      (r) => r.acronimoId === acronimoId && r.turno === turno
    );
  }

  complementarioRegistrado(): boolean {
    return this.complementarioDelDia() !== null;
  }

  cirugiaComplementarioRegistrado(): boolean {
    return this.cirugiaReporteDelDia() !== null;
  }

  pacienteTurnoRegistrado(turno: TurnoSupervision, area: AreaPacientesReportados = 'MEDICINA'): boolean {
    const lista = area === 'CIRUGIA' ? this.pacientesCirugiaDelDia() : this.pacientesMedicinaDelDia();
    return lista.some((p) => p.turno === turno);
  }

  conteoPacientesTurno(turno: TurnoSupervision, area: AreaPacientesReportados = 'MEDICINA'): number {
    const lista = area === 'CIRUGIA' ? this.pacientesCirugiaDelDia() : this.pacientesMedicinaDelDia();
    return lista.filter((p) => p.turno === turno).length;
  }

  seleccionarAcronimo(acronimo: Acronimo): void {
    this.acronimoSeleccionado.set(acronimo);
    this.turnoInicialFormulario.set(null);
    this.enfocarInfectosFormulario.set(false);
    this.vista.set('formulario');
  }

  seleccionarComplementarios(): void {
    this.vista.set('complementarios');
  }

  seleccionarPacientesMedicina(): void {
    this.pacientesAreaVista.set('MEDICINA');
    this.vista.set('pacientes');
  }

  seleccionarPacientesCirugia(): void {
    this.pacientesAreaVista.set('CIRUGIA');
    this.vista.set('pacientes');
  }

  seleccionarMotivoAusentismo(): void {
    this.extraAreaVista.set(this.areaExtraActual());
    this.vista.set('motivo_ausentismo');
  }

  seleccionarRrhhDemanda(): void {
    this.extraAreaVista.set(this.areaExtraActual());
    this.vista.set('rrhh_demanda');
  }

  seleccionarCoberturaAusentismo(): void {
    this.extraAreaVista.set(this.areaExtraActual());
    this.vista.set('cobertura_ausentismo');
  }

  volverAreas(): void {
    this.vista.set('areas');
    this.areaSeleccionada.set(null);
    this.acronimoSeleccionado.set(null);
    this.acronimos.set([]);
    this.registrosDelDia.set([]);
    this.registrosAsistenciaDelDia.set([]);
    this.complementarioDelDia.set(null);
    this.cirugiaReporteDelDia.set(null);
    this.pacientesMedicinaDelDia.set([]);
    this.pacientesCirugiaDelDia.set([]);
  }

  volverAcronimos(): void {
    this.vista.set('acronimos');
    this.acronimoSeleccionado.set(null);
    this.cargarRegistrosDelDia();
  }

  tituloArea(): string {
    const area = this.areas.find((a) => a.key === this.areaSeleccionada());
    return area?.titulo ?? '';
  }

  turnoDesc(turno: TurnoSupervision): string {
    return this.turnosInfo.find((t) => t.value === turno)?.desc ?? '';
  }

  imprimirReportePdf(): void {
    const area = this.areaSeleccionada();
    if (!area || area === 'RESUMEN_ESTADISTICO') return;

    if (area === 'ASISTENCIA') {
      this.asistenciaReporteService.imprimir(
        this.acronimos(),
        this.registrosAsistenciaDelDia(),
        this.fechaReporte()
      );
      return;
    }

    if (area === 'MEDICINA') {
      this.imprimirMedicinaConComplementarios();
      return;
    }

    if (area === 'CIRUGIA') {
      this.imprimirCirugiaConComplementarios();
      return;
    }

    this.reporteService.imprimir(
      area,
      this.acronimosGrid(),
      this.registrosDelDia(),
      this.fechaReporte()
    );
  }

  exportarReporteExcel(): void {
    if (this.esMedicina()) {
      this.imprimirMedicinaConComplementarios(true);
      return;
    }
    if (this.esCirugia()) {
      this.imprimirCirugiaConComplementarios(true);
    }
  }

  private imprimirMedicinaConComplementarios(soloExcel = false): void {
    const fecha = this.fechaReporte();

    if (soloExcel) {
      const cached = this.complementarioDelDia();
      const usarCache = cached != null && this.fechaReporteCoincide(cached.fecha, fecha);
      const emitirExcel = (comp: ComplementarioMedicina | null) => {
        this.reporteService.exportarExcelMedicina(
          this.acronimosGrid(),
          this.registrosDelDia(),
          fecha,
          comp
        );
      };
      if (usarCache) {
        emitirExcel(cached);
        return;
      }
      this.complementarioService.buscar(fecha).subscribe({
        next: (comp) => {
          this.complementarioDelDia.set(comp);
          emitirExcel(comp);
        },
        error: () => emitirExcel(null),
      });
      return;
    }

    forkJoin({
      comp: this.complementarioService.buscar(fecha).pipe(catchError(() => of(null))),
      anexos: this.cargarAnexosListas(fecha, 'MEDICINA'),
    }).subscribe(({ comp, anexos }) => {
      if (comp) this.complementarioDelDia.set(comp);
      this.reporteService.imprimir(
        'MEDICINA',
        this.acronimosGrid(),
        this.registrosDelDia(),
        fecha,
        comp,
        undefined,
        anexos
      );
    });
  }

  private cargarAnexosListas(fecha: string, area: AreaExtraSupervision) {
    type AnexoListaRaw =
      | PacienteReportado[]
      | RrhhDemandaItem[]
      | MotivoAusentismoItem[]
      | CoberturaAusentismoItem[];
    const reqs: Record<string, Observable<AnexoListaRaw>> = {
      pacientes: this.pacienteService.listar(fecha, area).pipe(catchError(() => of([] as PacienteReportado[]))),
    };
    for (const turno of TURNOS_ANEXO_LISTAS) {
      reqs[`demanda_${turno}`] = this.listaExtraService
        .listar('demanda', fecha, turno, area)
        .pipe(catchError(() => of([])));
      reqs[`motivo_${turno}`] = this.listaExtraService
        .listar('motivo', fecha, turno, area)
        .pipe(catchError(() => of([])));
      reqs[`cobertura_${turno}`] = this.listaExtraService
        .listar('cobertura', fecha, turno, area)
        .pipe(catchError(() => of([])));
    }
    return forkJoin(reqs).pipe(map((raw) => this.mapearAnexosListas(fecha, raw)));
  }

  private mapearAnexosListas(
    fecha: string,
    raw: Record<string, PacienteReportado[] | RrhhDemandaItem[] | MotivoAusentismoItem[] | CoberturaAusentismoItem[]>
  ): AnexosListasReporte {
    const pacientes = (raw['pacientes'] as PacienteReportado[]).filter((p) => esTurnoSupervision(p.turno));
    const porTurno = <T>(key: string, turno: TurnoAnexoListas): T[] =>
      (raw[`${key}_${turno}`] as T[]) ?? [];

    const pacientesPorTurno = {} as Record<TurnoAnexoListas, PacienteReportado[]>;
    const demanda = {} as Record<TurnoAnexoListas, RrhhDemandaItem[]>;
    const motivo = {} as Record<TurnoAnexoListas, MotivoAusentismoItem[]>;
    const cobertura = {} as Record<TurnoAnexoListas, CoberturaAusentismoItem[]>;

    for (const turno of TURNOS_ANEXO_LISTAS) {
      pacientesPorTurno[turno] = pacientes.filter((p) => p.turno === turno);
      demanda[turno] = porTurno<RrhhDemandaItem>('demanda', turno);
      motivo[turno] = porTurno<MotivoAusentismoItem>('motivo', turno);
      cobertura[turno] = porTurno<CoberturaAusentismoItem>('cobertura', turno);
    }

    return {
      fechaTexto: this.formatearFechaAnexo(fecha),
      pacientes: pacientesPorTurno,
      demanda,
      motivo,
      cobertura,
    };
  }

  private formatearFechaAnexo(fecha: string): string {
    const [y, m, d] = fecha.split('-');
    const meses = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ];
    const mes = meses[parseInt(m, 10) - 1] ?? m;
    return `${parseInt(d, 10)} DE ${mes} ${y}`;
  }

  private imprimirCirugiaConComplementarios(soloExcel = false): void {
    const fecha = this.fechaReporte();

    if (soloExcel) {
      const cached = this.cirugiaReporteDelDia();
      const usarCache = cached != null && this.fechaReporteCoincide(cached.fecha, fecha);
      const emitirExcel = (reporte: CirugiaReporteDia | null) => {
        this.reporteService.exportarExcelCirugia(
          this.acronimosGrid(),
          this.registrosDelDia(),
          fecha,
          reporte
        );
      };
      if (usarCache) {
        emitirExcel(cached);
        return;
      }
      this.cirugiaReporteService.buscar(fecha).subscribe({
        next: (reporte) => {
          this.cirugiaReporteDelDia.set(reporte);
          emitirExcel(reporte);
        },
        error: () => emitirExcel(null),
      });
      return;
    }

    forkJoin({
      reporte: this.cirugiaReporteService.buscar(fecha).pipe(catchError(() => of(null))),
      anexos: this.cargarAnexosListas(fecha, 'CIRUGIA'),
    }).subscribe(({ reporte, anexos }) => {
      if (reporte) this.cirugiaReporteDelDia.set(reporte);
      this.reporteService.imprimir(
        'CIRUGIA',
        this.acronimosGrid(),
        this.registrosDelDia(),
        fecha,
        undefined,
        reporte,
        anexos
      );
    });
  }

  /** @deprecated use imprimirReportePdf */
  imprimirReporte(): void {
    this.imprimirReportePdf();
  }

  private fechaLocal(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /** Compara fechas ISO aunque el backend devuelva timestamp (ej. 2026-06-18T00:00:00). */
  private fechaReporteCoincide(fechaRegistro: string | null | undefined, fecha: string): boolean {
    if (!fechaRegistro) return false;
    return fechaRegistro.slice(0, 10) === fecha.slice(0, 10);
  }
}
