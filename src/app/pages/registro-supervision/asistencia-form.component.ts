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
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../material/material.module';
import { Acronimo } from '../../model/acronimo';
import {
  CATEGORIAS_ASISTENCIA,
  RegistroAsistencia,
  RegistroAsistenciaRequest,
} from '../../model/registro-asistencia';
import { TURNOS, TurnoSupervision } from '../../model/registro-supervision';
import { RegistroAsistenciaService } from '../../services/registro-asistencia.service';

@Component({
  selector: 'app-asistencia-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './asistencia-form.component.html',
  styleUrls: ['./asistencia-form.component.css'],
})
export class AsistenciaFormComponent implements OnInit, OnChanges {
  @Input({ required: true }) acronimo!: Acronimo;
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  categorias = CATEGORIAS_ASISTENCIA;
  turnos = TURNOS;
  turnoSeleccionado = signal<TurnoSupervision>('M');
  form!: FormGroup;
  registroId = signal<number | null>(null);
  turnosConDatos = signal<Set<TurnoSupervision>>(new Set());
  auditInfo = signal<{ createdBy?: string; updatedBy?: string; updatedAt?: string } | null>(null);
  programadoFuente = signal<string | null>(null);
  programadoConDatos = signal(false);
  cargando = signal(false);
  guardando = signal(false);

  constructor(
    private fb: FormBuilder,
    private service: RegistroAsistenciaService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.cargarEstadoTurnos();
    this.cargarRegistro();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.form && changes['acronimo'] && !changes['acronimo'].firstChange) {
      this.turnoSeleccionado.set('M');
      this.cargarEstadoTurnos();
      this.cargarRegistro();
    }
    if (this.form && changes['fechaReporte'] && !changes['fechaReporte'].firstChange) {
      this.turnoSeleccionado.set('M');
      this.cargarEstadoTurnos();
      this.cargarRegistro();
    }
  }

  private buildForm(): void {
    const n = [0, [Validators.min(0)]];
    this.form = this.fb.group({
      enfProgramado: n,
      enfFaltas: n,
      enfDescMedico: n,
      enfLicSinGoce: n,
      enfVacInprevistas: n,
      enfLicGravidez: n,
      enfOtros: n,
      tcaProgramado: n,
      tcaFaltas: n,
      tcaDescMedico: n,
      tcaLicSinGoce: n,
      tcaVacInprevistas: n,
      tcaLicGravidez: n,
      tcaOtros: n,
    });
    this.form.get('enfProgramado')?.disable();
    this.form.get('tcaProgramado')?.disable();
  }

  seleccionarTurno(turno: TurnoSupervision): void {
    this.turnoSeleccionado.set(turno);
    this.cargarRegistro();
  }

  cambiarFecha(ev: Event): void {
    const nueva = (ev.target as HTMLInputElement).value;
    this.fechaReporteChange.emit(nueva);
    this.turnoSeleccionado.set('M');
    this.cargarEstadoTurnos(nueva);
    this.cargarRegistro(nueva);
  }

  cargarEstadoTurnos(fecha = this.fechaReporte): void {
    this.service.listar(fecha).subscribe({
      next: (lista) => {
        const turnos = lista
          .filter((r) => r.acronimoId === this.acronimo.id)
          .map((r) => r.turno);
        this.turnosConDatos.set(new Set(turnos));
      },
    });
  }

  cargarRegistro(fecha = this.fechaReporte): void {
    this.cargando.set(true);
    this.service
      .buscar(fecha, this.acronimo.id, this.turnoSeleccionado())
      .subscribe({
        next: (data) => {
          if (data) {
            this.patchForm(data);
            this.registroId.set(data.id);
            this.auditInfo.set({
              createdBy: data.createdBy ?? undefined,
              updatedBy: data.updatedBy ?? undefined,
              updatedAt: data.updatedAt ?? undefined,
            });
          } else {
            this.resetForm();
            this.registroId.set(null);
            this.auditInfo.set(null);
          }
          this.aplicarProgramadoSugerido();
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false),
      });
  }

  private aplicarProgramadoSugerido(): void {
    this.service
      .programadoSugerido(this.fechaReporte, this.acronimo.uuhh, this.turnoSeleccionado())
      .subscribe({
        next: (s) => {
          this.form.patchValue({
            enfProgramado: s.enfProgramado ?? 0,
            tcaProgramado: s.tcaProgramado ?? 0,
          });
          const tieneFuente = (s.enfProgramado ?? 0) > 0 || (s.tcaProgramado ?? 0) > 0;
          this.programadoConDatos.set(tieneFuente);
          this.programadoFuente.set(
            tieneFuente
              ? 'Personal programado importado desde supervisión (Medicina/Cirugía y complementarios). Solo lectura.'
              : 'Programado sin datos de supervisión para esta fecha y turno. Complete los formularios de área.'
          );
        },
      });
  }

  private patchForm(r: RegistroAsistencia): void {
    this.form.patchValue({
      enfProgramado: r.enfProgramado ?? 0,
      enfFaltas: r.enfFaltas ?? 0,
      enfDescMedico: r.enfDescMedico ?? 0,
      enfLicSinGoce: r.enfLicSinGoce ?? 0,
      enfVacInprevistas: r.enfVacInprevistas ?? 0,
      enfLicGravidez: r.enfLicGravidez ?? 0,
      enfOtros: r.enfOtros ?? 0,
      tcaProgramado: r.tcaProgramado ?? 0,
      tcaFaltas: r.tcaFaltas ?? 0,
      tcaDescMedico: r.tcaDescMedico ?? 0,
      tcaLicSinGoce: r.tcaLicSinGoce ?? 0,
      tcaVacInprevistas: r.tcaVacInprevistas ?? 0,
      tcaLicGravidez: r.tcaLicGravidez ?? 0,
      tcaOtros: r.tcaOtros ?? 0,
    });
  }

  private resetForm(): void {
    this.form.reset({
      enfProgramado: 0,
      enfFaltas: 0,
      enfDescMedico: 0,
      enfLicSinGoce: 0,
      enfVacInprevistas: 0,
      enfLicGravidez: 0,
      enfOtros: 0,
      tcaProgramado: 0,
      tcaFaltas: 0,
      tcaDescMedico: 0,
      tcaLicSinGoce: 0,
      tcaVacInprevistas: 0,
      tcaLicGravidez: 0,
      tcaOtros: 0,
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const req: RegistroAsistenciaRequest = {
      fecha: this.fechaReporte,
      turno: this.turnoSeleccionado(),
      acronimoId: this.acronimo.id,
      ...raw,
    };
    this.guardando.set(true);
    const id = this.registroId();
    const obs = id ? this.service.actualizar(id, req) : this.service.guardar(req);
    obs.subscribe({
      next: (data) => {
        this.registroId.set(data.id);
        this.auditInfo.set({
          createdBy: data.createdBy ?? undefined,
          updatedBy: data.updatedBy ?? undefined,
          updatedAt: data.updatedAt ?? undefined,
        });
        this.guardando.set(false);
        this.cargarEstadoTurnos();
        this.registrosActualizados.emit();
        this.snack.open(
          id ? 'Registro actualizado correctamente' : 'Registro guardado correctamente',
          'OK',
          { duration: 3000, panelClass: 'snack-ok' }
        );
      },
      error: () => this.guardando.set(false),
    });
  }

  turnoLabel(): string {
    const t = this.turnos.find((x) => x.value === this.turnoSeleccionado());
    return t ? t.desc : '';
  }

  turnoTieneDatos(turno: TurnoSupervision): boolean {
    return this.turnosConDatos().has(turno);
  }
}
