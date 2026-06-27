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
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { MaterialModule } from '../../material/material.module';
import { Acronimo } from '../../model/acronimo';
import { calcularEdad, Paciente } from '../../model/paciente';
import {
  AreaPacientesReportados,
  PacienteReportado,
  PacienteReportadoItemRequest,
  TURNO_PACIENTES_GENERAL,
  TurnoPacienteReportado,
} from '../../model/paciente-reportado';
import { TURNOS, TURNOS_UNIDAD, TurnoSupervision, esTurno7am, filtrarTurnosSupervision, turnoPlantilla7am } from '../../model/registro-supervision';
import { AcronimoService } from '../../services/acronimo.service';
import { PacienteReportadoService } from '../../services/paciente-reportado.service';
import { PacienteCatalogoDialogComponent } from './paciente-catalogo-dialog.component';

@Component({
  selector: 'app-pacientes-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './pacientes-form.component.html',
  styleUrls: ['./pacientes-form.component.css', './medicina-form.component.css'],
})
export class PacientesFormComponent implements OnInit, OnChanges {
  @Input() turno?: TurnoSupervision;
  @Input() sinTurno = false;
  /** @deprecated use area */
  @Input() desdeMedicina = false;
  @Input() area: AreaPacientesReportados = 'MEDICINA';
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  turnosDisponibles() {
    return this.conTurnoIntegrado() ? TURNOS_UNIDAD : TURNOS;
  }
  turnoSeleccionado = signal<TurnoSupervision>('M');
  turnosConDatos = signal<Set<TurnoSupervision>>(new Set());
  pacienteSeleccionado = signal<Paciente | null>(null);
  acronimosCatalogo = signal<Acronimo[]>([]);
  acronimosFiltrados = signal<Acronimo[]>([]);
  ingresoForm!: FormGroup;
  pacientesLista = signal<PacienteReportadoItemRequest[]>([]);
  cargando = signal(false);
  guardando = signal(false);

  constructor(
    private fb: FormBuilder,
    private service: PacienteReportadoService,
    private acronimoService: AcronimoService,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    if (this.desdeMedicina && this.area === 'MEDICINA') {
      // compat: desdeMedicina sin area explícita
    } else if (this.desdeMedicina) {
      this.area = 'MEDICINA';
    }
    this.buildForm();
    this.cargarAcronimos();
    if (this.conTurnoIntegrado()) {
      this.cargarEstadoTurnos();
    }
    this.cargarPacientes();
    this.ingresoForm.get('uuhh')?.valueChanges.subscribe((v) => this.filtrarAcronimos(String(v ?? '')));
  }

  conTurnoIntegrado(): boolean {
    return !this.sinTurno && (this.area === 'MEDICINA' || this.area === 'CIRUGIA');
  }

  tituloArea(): string {
    return this.area === 'CIRUGIA' ? 'Cirugía' : 'Medicina';
  }

  private cargarAcronimos(): void {
    if (this.area === 'CIRUGIA') {
      this.acronimoService.listar('CIRUGIA').subscribe({
        next: (cirugia) => {
          const todos = [...cirugia].sort((a, b) => (a.uuhh ?? '').localeCompare(b.uuhh ?? '', 'es'));
          this.acronimosCatalogo.set(todos);
          this.acronimosFiltrados.set(todos.slice(0, 15));
        },
        error: () => {
          this.acronimosCatalogo.set([]);
          this.acronimosFiltrados.set([]);
        },
      });
      return;
    }

    forkJoin({
      medicina: this.acronimoService.listar('MEDICINA'),
      cirugia: this.acronimoService.listar('CIRUGIA'),
    }).subscribe({
      next: ({ medicina, cirugia }) => {
        const todos = [...medicina, ...cirugia].sort((a, b) =>
          (a.uuhh ?? '').localeCompare(b.uuhh ?? '', 'es')
        );
        this.acronimosCatalogo.set(todos);
        this.acronimosFiltrados.set(todos.slice(0, 15));
      },
      error: () => {
        this.acronimosCatalogo.set([]);
        this.acronimosFiltrados.set([]);
      },
    });
  }

  filtrarAcronimos(query: string): void {
    const q = query.trim().toLowerCase();
    const todos = this.acronimosCatalogo();
    if (!q) {
      this.acronimosFiltrados.set(todos.slice(0, 15));
      return;
    }
    this.acronimosFiltrados.set(
      todos
        .filter(
          (a) =>
            (a.uuhh ?? '').toLowerCase().includes(q) ||
            (a.uuhhdesc ?? '').toLowerCase().includes(q)
        )
        .slice(0, 20)
    );
  }

  onUuhhFocus(): void {
    this.filtrarAcronimos(String(this.ingresoForm.get('uuhh')?.value ?? ''));
  }

  private uuhhEsValido(codigo: string): boolean {
    const c = codigo.trim().toUpperCase();
    return this.acronimosCatalogo().some((a) => (a.uuhh ?? '').toUpperCase() === c);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.ingresoForm) return;
    if (changes['desdeMedicina']?.currentValue && !changes['area']) {
      this.area = 'MEDICINA';
    }
    if (changes['fechaReporte'] && !changes['fechaReporte'].firstChange) {
      if (this.conTurnoIntegrado()) {
        this.turnoSeleccionado.set('M');
        this.cargarEstadoTurnos();
      }
      this.cargarPacientes();
      return;
    }
    if (
      (changes['turno'] || changes['sinTurno'] || changes['area'] || changes['desdeMedicina']) &&
      !(changes['turno']?.firstChange && changes['fechaReporte']?.firstChange)
    ) {
      if (changes['area'] && !changes['area'].firstChange) {
        this.cargarAcronimos();
      }
      if (this.conTurnoIntegrado()) {
        this.turnoSeleccionado.set('M');
        this.cargarEstadoTurnos();
      }
      this.cargarPacientes();
    }
  }

  turnoEfectivo(): TurnoPacienteReportado {
    if (this.sinTurno) return TURNO_PACIENTES_GENERAL;
    if (this.conTurnoIntegrado()) return this.turnoSeleccionado();
    return this.turno ?? TURNO_PACIENTES_GENERAL;
  }

  seleccionarTurno(turno: TurnoSupervision): void {
    this.turnoSeleccionado.set(turno);
    this.limpiarIngreso();
    this.cargarPacientes();
  }

  cargarEstadoTurnos(fecha = this.fechaReporte): void {
    this.service.turnosConDatos(fecha, this.area).subscribe({
      next: (lista) => {
        const turnos = filtrarTurnosSupervision(lista);
        this.turnosConDatos.set(new Set(turnos));
      },
    });
  }

  turnoTieneDatos(turno: TurnoSupervision): boolean {
    return this.turnosConDatos().has(turno);
  }

  tieneDatos(): boolean {
    if (this.conTurnoIntegrado()) {
      return this.turnoTieneDatos(this.turnoSeleccionado());
    }
    return this.pacientesLista().length > 0;
  }

  private buildForm(): void {
    this.ingresoForm = this.fb.group({
      pacienteId: [null],
      uuhh: [''],
      cama: [''],
      fechaIngreso: [''],
      grado: [{ value: '', disabled: true }],
      apellidosNombres: [{ value: '', disabled: true }],
      edad: [{ value: null, disabled: true }],
      diagnosticoMedico: [''],
      observaciones: [''],
    });
  }

  abrirCatalogoPacientes(): void {
    const ref = this.dialog.open(PacienteCatalogoDialogComponent, {
      width: '760px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: { fechaReferencia: this.fechaReporte },
      panelClass: 'paciente-catalogo-panel',
    });
    ref.afterClosed().subscribe((p: Paciente | null) => {
      if (p) this.aplicarPaciente(p);
    });
  }

  private aplicarPaciente(p: Paciente): void {
    this.pacienteSeleccionado.set(p);
    const edad = calcularEdad(p.fechaNacimiento, this.fechaReporte);
    this.ingresoForm.patchValue({
      pacienteId: p.id,
      grado: p.grado ?? '',
      apellidosNombres: p.nombresCompletos,
      edad,
    });
  }

  private mapearItem(raw: Record<string, unknown>): PacienteReportadoItemRequest {
    return {
      pacienteId: raw['pacienteId'] != null ? Number(raw['pacienteId']) : null,
      uuhh: String(raw['uuhh'] ?? '').trim(),
      cama: raw['cama'] ? String(raw['cama']) : null,
      fechaIngreso: raw['fechaIngreso'] ? String(raw['fechaIngreso']) : null,
      grado: raw['grado'] ? String(raw['grado']) : null,
      apellidosNombres: String(raw['apellidosNombres'] ?? '').trim(),
      edad: raw['edad'] != null && raw['edad'] !== '' ? Number(raw['edad']) : null,
      diagnosticoMedico: raw['diagnosticoMedico'] ? String(raw['diagnosticoMedico']) : null,
      observaciones: raw['observaciones'] ? String(raw['observaciones']) : null,
    };
  }

  private mapearDesdeApi(p: PacienteReportado): PacienteReportadoItemRequest {
    return {
      pacienteId: p.pacienteId ?? null,
      uuhh: p.uuhh ?? '',
      cama: p.cama ?? null,
      fechaIngreso: p.fechaIngreso ?? null,
      grado: p.grado ?? null,
      apellidosNombres: p.apellidosNombres ?? '',
      edad: p.edad ?? null,
      diagnosticoMedico: p.diagnosticoMedico ?? null,
      observaciones: p.observaciones ?? null,
    };
  }

  private validarFormularioIngreso(): PacienteReportadoItemRequest | null {
    if (!this.ingresoForm.get('pacienteId')?.value) {
      this.snack.open('Seleccione un paciente con el botón «Nuevo paciente»', 'OK', {
        duration: 3500,
        panelClass: 'snack-warn',
      });
      return null;
    }
    const uuhh = String(this.ingresoForm.get('uuhh')?.value ?? '').trim();
    if (!uuhh) {
      this.snack.open('Seleccione la UUHH del paciente', 'OK', {
        duration: 3500,
        panelClass: 'snack-warn',
      });
      return null;
    }
    if (!this.uuhhEsValido(uuhh)) {
      const msg =
        this.area === 'CIRUGIA'
          ? 'Seleccione una UUHH válida de Cirugía'
          : 'Seleccione una UUHH válida de la lista (Medicina o Cirugía)';
      this.snack.open(msg, 'OK', {
        duration: 4000,
        panelClass: 'snack-warn',
      });
      return null;
    }
    const item = this.mapearItem(this.ingresoForm.getRawValue());
    item.uuhh = uuhh.toUpperCase();
    if (!item.apellidosNombres?.trim()) {
      this.snack.open('El paciente seleccionado no tiene nombres registrados', 'OK', {
        duration: 3500,
        panelClass: 'snack-warn',
      });
      return null;
    }
    return item;
  }

  registrarPacienteTurno(): void {
    const item = this.validarFormularioIngreso();
    if (!item) return;

    const nuevaLista = [...this.pacientesLista(), item];
    this.pacientesLista.set(nuevaLista);
    this.limpiarIngreso();
    this.persistirLista(nuevaLista, 'Paciente registrado en el turno');
  }

  private persistirLista(items: PacienteReportadoItemRequest[], mensajeOk?: string): void {
    const lista = items.filter((v) => v.apellidosNombres?.trim() && v.uuhh?.trim());

    this.guardando.set(true);
    this.service
      .sincronizar({
        fecha: this.fechaReporte,
        turno: this.turnoEfectivo(),
        area: this.area,
        pacientes: lista,
      })
      .subscribe({
        next: (data) => {
          this.pacientesLista.set(data.map((p) => this.mapearDesdeApi(p)));
          this.guardando.set(false);
          this.registrosActualizados.emit();
          if (this.conTurnoIntegrado()) {
            this.cargarEstadoTurnos();
          }
          const msg =
            mensajeOk ??
            (lista.length === 0
              ? 'Listado del turno actualizado'
              : this.sinTurno
                ? `${data.length} paciente(s) guardado(s) — registro del día`
                : `${data.length} paciente(s) guardado(s) — Turno ${this.turnoEfectivo()}`);
          this.snack.open(msg, 'OK', { duration: 3000, panelClass: 'snack-ok' });
        },
        error: () => {
          this.guardando.set(false);
          this.cargarPacientes();
          this.snack.open('No se pudo guardar. Verifique los datos e intente de nuevo.', 'OK', {
            duration: 4000,
          });
        },
      });
  }

  private limpiarIngreso(): void {
    this.pacienteSeleccionado.set(null);
    this.ingresoForm.reset({
      pacienteId: null,
      uuhh: '',
      cama: '',
      fechaIngreso: '',
      grado: '',
      apellidosNombres: '',
      edad: null,
      diagnosticoMedico: '',
      observaciones: '',
    });
    this.ingresoForm.get('grado')?.disable();
    this.ingresoForm.get('apellidosNombres')?.disable();
    this.ingresoForm.get('edad')?.disable();
  }

  eliminarFila(i: number): void {
    const nuevaLista = this.pacientesLista().filter((_, idx) => idx !== i);
    this.pacientesLista.set(nuevaLista);
    this.persistirLista(nuevaLista, 'Paciente eliminado del turno');
  }

  cambiarFecha(ev: Event): void {
    const nueva = (ev.target as HTMLInputElement).value;
    this.fechaReporteChange.emit(nueva);
    if (this.conTurnoIntegrado()) {
      this.turnoSeleccionado.set('M');
      this.cargarEstadoTurnos(nueva);
    }
    if (this.pacienteSeleccionado()) {
      const p = this.pacienteSeleccionado()!;
      this.ingresoForm.patchValue({ edad: calcularEdad(p.fechaNacimiento, nueva) });
    }
    this.cargarPacientes(nueva);
  }

  cargarPacientes(fecha = this.fechaReporte): void {
    this.cargando.set(true);
    const turno = this.turnoEfectivo();
    this.service.listar(fecha, this.area, turno).subscribe({
      next: (data) => {
        if (data.length > 0 || !esTurno7am(turno as TurnoSupervision)) {
          this.pacientesLista.set(data.map((p) => this.mapearDesdeApi(p)));
          this.cargando.set(false);
          return;
        }
        this.service.listar(fecha, this.area, turnoPlantilla7am()).subscribe({
          next: (plantilla) => {
            this.pacientesLista.set(plantilla.map((p) => this.mapearDesdeApi(p)));
            this.cargando.set(false);
          },
          error: () => {
            this.pacientesLista.set([]);
            this.cargando.set(false);
          },
        });
      },
      error: () => {
        this.pacientesLista.set([]);
        this.cargando.set(false);
      },
    });
  }

  turnoLabel(): string {
    if (this.sinTurno) return 'Registro general del día';
    const turno = this.conTurnoIntegrado() ? this.turnoSeleccionado() : this.turno;
    return this.turnosDisponibles().find((t) => t.value === turno)?.desc ?? '';
  }

  valorCampo(p: PacienteReportadoItemRequest, campo: keyof PacienteReportadoItemRequest): string {
    const v = p[campo];
    if (v === null || v === undefined || v === '') return '—';
    return String(v);
  }
}
