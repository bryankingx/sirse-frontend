import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  signal,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MaterialModule } from '../../material/material.module';
import { Acronimo } from '../../model/acronimo';
import {
  celdaDesdeRegistro,
  celdaKey,
  celdaVacia,
  CeldaTurnoAsistencia,
  TURNOS_ASISTENCIA,
  valorEnfCelda,
  valorTcaCelda,
} from '../../model/asistencia-matriz';
import {
  CATEGORIAS_ASISTENCIA,
  RegistroAsistencia,
  RegistroAsistenciaRequest,
} from '../../model/registro-asistencia';
import { TurnoSupervision } from '../../model/registro-supervision';
import { AcronimoService } from '../../services/acronimo.service';
import { AsistenciaReporteService } from '../../services/asistencia-reporte.service';
import { RegistroAsistenciaService } from '../../services/registro-asistencia.service';

@Component({
  selector: 'app-asistencia-matriz-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './asistencia-matriz-form.component.html',
  styleUrls: ['./asistencia-matriz-form.component.css'],
})
export class AsistenciaMatrizFormComponent implements OnInit, OnChanges {
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  categorias = CATEGORIAS_ASISTENCIA;
  turnos = TURNOS_ASISTENCIA;
  acronimos = signal<Acronimo[]>([]);
  celdas = signal<Record<string, CeldaTurnoAsistencia>>({});
  cargando = signal(false);
  guardando = signal(false);

  constructor(
    private acronimoService: AcronimoService,
    private service: RegistroAsistenciaService,
    private reporteService: AsistenciaReporteService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fechaReporte'] && !changes['fechaReporte'].firstChange) {
      this.cargarTodo();
    }
  }

  cambiarFecha(ev: Event): void {
    const nueva = (ev.target as HTMLInputElement).value;
    this.fechaReporteChange.emit(nueva);
    this.cargarTodo(nueva);
  }

  cargarTodo(fecha = this.fechaReporte): void {
    this.cargando.set(true);
    this.acronimoService.listar('ASISTENCIA').subscribe({
      next: (acronimos) => {
        this.acronimos.set(acronimos);
        this.service.listar(fecha).subscribe({
          next: (registros) => {
            this.inicializarCeldas(acronimos, registros);
            this.aplicarProgramadoSugerido(acronimos, fecha);
          },
          error: () => this.cargando.set(false),
        });
      },
      error: () => this.cargando.set(false),
    });
  }

  private inicializarCeldas(acronimos: Acronimo[], registros: RegistroAsistencia[]): void {
    const map: Record<string, CeldaTurnoAsistencia> = {};
    for (const a of acronimos) {
      for (const t of this.turnos) {
        const key = celdaKey(a.id, t);
        const reg = registros.find((r) => r.acronimoId === a.id && r.turno === t);
        map[key] = reg ? celdaDesdeRegistro(reg) : celdaVacia();
      }
    }
    this.celdas.set(map);
  }

  private aplicarProgramadoSugerido(acronimos: Acronimo[], fecha: string): void {
    const requests = acronimos.flatMap((a) =>
      this.turnos.map((t) =>
        this.service.programadoSugerido(fecha, a.uuhh, t).pipe(
          catchError(() => of({ enfProgramado: 0, tcaProgramado: 0 }))
        )
      )
    );
    if (!requests.length) {
      this.cargando.set(false);
      return;
    }
    forkJoin(requests).subscribe({
      next: (resultados) => {
        let i = 0;
        const map = { ...this.celdas() };
        for (const a of acronimos) {
          for (const t of this.turnos) {
            const s = resultados[i++];
            const key = celdaKey(a.id, t);
            map[key] = {
              ...map[key],
              enfProgramado: s.enfProgramado ?? 0,
              tcaProgramado: s.tcaProgramado ?? 0,
            };
          }
        }
        this.celdas.set(map);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  celda(acronimoId: number, turno: TurnoSupervision): CeldaTurnoAsistencia {
    return this.celdas()[celdaKey(acronimoId, turno)] ?? celdaVacia();
  }

  valorEnf(acronimoId: number, turno: TurnoSupervision, campo: (typeof CATEGORIAS_ASISTENCIA)[number]['key']): number {
    return valorEnfCelda(this.celda(acronimoId, turno), campo);
  }

  valorTca(acronimoId: number, turno: TurnoSupervision, campo: (typeof CATEGORIAS_ASISTENCIA)[number]['tcaKey']): number {
    return valorTcaCelda(this.celda(acronimoId, turno), campo);
  }

  subtotal(acronimoId: number, turno: TurnoSupervision, catIdx: number): number {
    const c = this.categorias[catIdx];
    return this.valorEnf(acronimoId, turno, c.key) + this.valorTca(acronimoId, turno, c.tcaKey);
  }

  subtotalCategoria(acronimoId: number, catIdx: number, turno: TurnoSupervision): number {
    return this.subtotal(acronimoId, turno, catIdx);
  }

  totalGeneral(catIdx: number, turno: TurnoSupervision): number {
    return this.acronimos().reduce((sum, a) => sum + this.subtotalCategoria(a.id, catIdx, turno), 0);
  }

  totalGeneralTurno(catIdx: number): { M: number; T: number; N: number } {
    return {
      M: this.totalGeneral(catIdx, 'M'),
      T: this.totalGeneral(catIdx, 'T'),
      N: this.totalGeneral(catIdx, 'N'),
    };
  }

  onInputEnf(
    acronimoId: number,
    turno: TurnoSupervision,
    campo: (typeof CATEGORIAS_ASISTENCIA)[number]['key'],
    ev: Event
  ): void {
    if (this.categorias.find((c) => c.key === campo)?.programado) return;
    const v = Math.max(0, Number((ev.target as HTMLInputElement).value) || 0);
    const key = celdaKey(acronimoId, turno);
    this.celdas.set({
      ...this.celdas(),
      [key]: { ...this.celda(acronimoId, turno), [campo]: v },
    });
  }

  onInputTca(
    acronimoId: number,
    turno: TurnoSupervision,
    campo: (typeof CATEGORIAS_ASISTENCIA)[number]['tcaKey'],
    ev: Event
  ): void {
    if (this.categorias.find((c) => c.tcaKey === campo)?.programado) return;
    const v = Math.max(0, Number((ev.target as HTMLInputElement).value) || 0);
    const key = celdaKey(acronimoId, turno);
    this.celdas.set({
      ...this.celdas(),
      [key]: { ...this.celda(acronimoId, turno), [campo]: v },
    });
  }

  imprimir(): void {
    const registros = this.aRegistros();
    this.reporteService.imprimir(this.acronimos(), registros, this.fechaReporte);
  }

  guardar(): void {
    const acronimos = this.acronimos();
    const ops = acronimos.flatMap((a) =>
      this.turnos.map((t) => {
        const key = celdaKey(a.id, t);
        const c = this.celdas()[key];
        if (!c) return of(null);
        const req: RegistroAsistenciaRequest = {
          fecha: this.fechaReporte,
          turno: t,
          acronimoId: a.id,
          enfProgramado: c.enfProgramado,
          enfFaltas: c.enfFaltas,
          enfDescMedico: c.enfDescMedico,
          enfLicSinGoce: c.enfLicSinGoce,
          enfVacInprevistas: c.enfVacInprevistas,
          enfLicGravidez: c.enfLicGravidez,
          enfOtros: c.enfOtros,
          tcaProgramado: c.tcaProgramado,
          tcaFaltas: c.tcaFaltas,
          tcaDescMedico: c.tcaDescMedico,
          tcaLicSinGoce: c.tcaLicSinGoce,
          tcaVacInprevistas: c.tcaVacInprevistas,
          tcaLicGravidez: c.tcaLicGravidez,
          tcaOtros: c.tcaOtros,
        };
        return c.registroId
          ? this.service.actualizar(c.registroId, req)
          : this.service.guardar(req);
      })
    );

    this.guardando.set(true);
    forkJoin(ops).subscribe({
      next: (resultados) => {
        const map = { ...this.celdas() };
        let i = 0;
        for (const a of acronimos) {
          for (const t of this.turnos) {
            const res = resultados[i++];
            if (res?.id) {
              map[celdaKey(a.id, t)] = { ...map[celdaKey(a.id, t)], registroId: res.id };
            }
          }
        }
        this.celdas.set(map);
        this.guardando.set(false);
        this.registrosActualizados.emit();
        this.snack.open('Asistencia guardada correctamente', 'OK', {
          duration: 3000,
          panelClass: 'snack-ok',
        });
      },
      error: () => this.guardando.set(false),
    });
  }

  private aRegistros(): RegistroAsistencia[] {
    return this.acronimos().flatMap((a) =>
      this.turnos.map((t) => {
        const c = this.celda(a.id, t);
        return {
          id: c.registroId ?? 0,
          fecha: this.fechaReporte,
          turno: t,
          acronimoId: a.id,
          acronimoUuhh: a.uuhh,
          enfProgramado: c.enfProgramado,
          enfFaltas: c.enfFaltas,
          enfDescMedico: c.enfDescMedico,
          enfLicSinGoce: c.enfLicSinGoce,
          enfVacInprevistas: c.enfVacInprevistas,
          enfLicGravidez: c.enfLicGravidez,
          enfOtros: c.enfOtros,
          tcaProgramado: c.tcaProgramado,
          tcaFaltas: c.tcaFaltas,
          tcaDescMedico: c.tcaDescMedico,
          tcaLicSinGoce: c.tcaLicSinGoce,
          tcaVacInprevistas: c.tcaVacInprevistas,
          tcaLicGravidez: c.tcaLicGravidez,
          tcaOtros: c.tcaOtros,
        };
      })
    );
  }

  colspanTotal(): number {
    return 1 + this.categorias.length * 3;
  }
}
