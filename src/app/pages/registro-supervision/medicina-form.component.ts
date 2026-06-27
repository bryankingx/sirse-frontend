import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  signal,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../material/material.module';
import { Acronimo } from '../../model/acronimo';
import {
  AreaSupervision,
  RegistroSupervision,
  RegistroSupervisionRequest,
  TURNOS_UNIDAD,
  TurnoSupervision,
  configArea,
  esTurno7am,
  turnoPlantilla7am,
} from '../../model/registro-supervision';
import { RegistroSupervisionService } from '../../services/registro-supervision.service';
import { NotificacionInfectoService } from '../../services/notificacion-infecto.service';

@Component({
  selector: 'app-medicina-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './medicina-form.component.html',
  styleUrls: ['./medicina-form.component.css'],
})
export class MedicinaFormComponent implements OnInit, OnChanges, AfterViewInit {
  @Input({ required: true }) acronimo!: Acronimo;
  @Input({ required: true }) area!: AreaSupervision;
  @Input({ required: true }) fechaReporte!: string;
  @Input() turnoInicial: TurnoSupervision | null = null;
  @Input() enfocarInfectos = false;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();
  @ViewChild('seccionInfectos') seccionInfectos?: ElementRef<HTMLElement>;

  turnos = TURNOS_UNIDAD;
  turnoSeleccionado = signal<TurnoSupervision>('M');
  form!: FormGroup;
  registroId = signal<number | null>(null);
  tieneDatos = signal(false);
  turnosConDatos = signal<Set<TurnoSupervision>>(new Set());
  auditInfo = signal<{ createdBy?: string; updatedBy?: string; updatedAt?: string } | null>(null);
  cargando = signal(false);
  guardando = signal(false);

  constructor(
    private fb: FormBuilder,
    private service: RegistroSupervisionService,
    private notifService: NotificacionInfectoService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.aplicarTurnoInicial();
    this.cargarEstadoTurnos();
    this.cargarRegistro();
  }

  ngAfterViewInit(): void {
    this.scrollAInfectosSiCorresponde();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.form && changes['acronimo'] && !changes['acronimo'].firstChange) {
      this.aplicarTurnoInicial();
      this.cargarEstadoTurnos();
      this.cargarRegistro();
    }
    if (this.form && changes['area'] && !changes['area'].firstChange) {
      this.aplicarTurnoInicial();
      this.cargarEstadoTurnos();
      this.cargarRegistro();
    }
    if (this.form && changes['fechaReporte'] && !changes['fechaReporte'].firstChange) {
      this.aplicarTurnoInicial();
      this.cargarEstadoTurnos();
      this.cargarRegistro();
    }
    if (this.form && (changes['turnoInicial'] || changes['enfocarInfectos'])) {
      this.aplicarTurnoInicial();
      if (changes['turnoInicial'] && !changes['turnoInicial'].firstChange) {
        this.cargarRegistro();
      }
      setTimeout(() => this.scrollAInfectosSiCorresponde(), 150);
    }
  }

  private aplicarTurnoInicial(): void {
    if (this.turnoInicial) {
      this.turnoSeleccionado.set(this.turnoInicial);
    }
  }

  private scrollAInfectosSiCorresponde(): void {
    if (!this.enfocarInfectos || !this.seccionInfectos) return;
    this.seccionInfectos.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private tieneInfectosEnFormulario(): boolean {
    const campos = [
      'infTbc',
      'infHepatitis',
      'infHiv',
      'infLeishmania',
      'infMalaria',
      'infDengue',
      'infCovid',
      'infIts',
    ];
    return campos.some((c) => Number(this.form.get(c)?.value) > 0);
  }

  private buildForm(): void {
    const n = [0, [Validators.min(0)]];
    this.form = this.fb.group({
      camasTropa: n,
      camasCapacidad: n,
      camasInoperativas: n,
      pacientesTotal: n,
      depNivelI: n,
      depNivelII: n,
      depNivelIII: n,
      depNivelIV: n,
      estadIngresos: n,
      estadEgresosAlta: n,
      estadEgresosFallecido: n,
      estadTraslados: n,
      estadDefunciones: n,
      estadLe: n,
      infTbc: n,
      infHepatitis: n,
      infHiv: n,
      infLeishmania: n,
      infMalaria: n,
      infDengue: n,
      infCovid: n,
      infIts: n,
      evLpp: n,
      evFlebitis: n,
      evCaidas: n,
      evFugas: n,
      evRams: n,
      viaInfusionContinua: n,
      viaVenoclisis: n,
      viaCentral: n,
      viaCateterPort: n,
      riesgoLpp: n,
      riesgoCaida: n,
      riesgoOtros: n,
      riesgoSuicidio: n,
      persEnfJefe: n,
      persEnfAsist: n,
      persTcas: n,
    });
    this.suscribirTotalPacientes();
  }

  private suscribirTotalPacientes(): void {
    const campos = ['depNivelI', 'depNivelII', 'depNivelIII', 'depNivelIV'];
    campos.forEach((c) => {
      this.form.get(c)?.valueChanges.subscribe(() => this.actualizarTotalPacientes());
    });
  }

  private actualizarTotalPacientes(): void {
    const campos = ['depNivelI', 'depNivelII', 'depNivelIII', 'depNivelIV'];
    const total = campos.reduce((sum, c) => sum + (Number(this.form.get(c)?.value) || 0), 0);
    this.form.get('pacientesTotal')?.setValue(total, { emitEvent: false });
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
    this.service.listar(fecha, this.area).subscribe({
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
    const turno = this.turnoSeleccionado();
    this.service.buscar(fecha, this.area, this.acronimo.id, turno).subscribe({
      next: (data) => {
        if (data) {
          this.aplicarRegistroCargado(data);
          this.finalizarCargaRegistro();
          return;
        }
        if (esTurno7am(turno)) {
          this.service.buscar(fecha, this.area, this.acronimo.id, turnoPlantilla7am()).subscribe({
            next: (nData) => {
              if (nData) {
                this.patchForm(nData);
                this.registroId.set(null);
                this.tieneDatos.set(false);
                this.auditInfo.set(null);
              } else {
                this.resetForm();
                this.registroId.set(null);
                this.tieneDatos.set(false);
                this.auditInfo.set(null);
              }
              this.finalizarCargaRegistro();
            },
            error: () => this.cargando.set(false),
          });
          return;
        }
        this.resetForm();
        this.registroId.set(null);
        this.tieneDatos.set(false);
        this.auditInfo.set(null);
        this.finalizarCargaRegistro();
      },
      error: () => this.cargando.set(false),
    });
  }

  private aplicarRegistroCargado(data: RegistroSupervision): void {
    this.patchForm(data);
    this.registroId.set(data.id);
    this.tieneDatos.set(true);
    this.auditInfo.set({
      createdBy: data.createdBy ?? undefined,
      updatedBy: data.updatedBy ?? undefined,
      updatedAt: data.updatedAt ?? undefined,
    });
  }

  private finalizarCargaRegistro(): void {
    this.cargando.set(false);
    if (this.enfocarInfectos) {
      setTimeout(() => this.scrollAInfectosSiCorresponde(), 200);
    }
  }

  private patchForm(r: RegistroSupervision): void {
    this.form.patchValue({
      camasTropa: r.camasTropa ?? 0,
      camasCapacidad: r.camasCapacidad ?? 0,
      camasInoperativas: r.camasInoperativas ?? 0,
      depNivelI: r.depNivelI ?? 0,
      depNivelII: r.depNivelII ?? 0,
      depNivelIII: r.depNivelIII ?? 0,
      depNivelIV: r.depNivelIV ?? 0,
      estadIngresos: r.estadIngresos ?? 0,
      estadEgresosAlta: r.estadEgresosAlta ?? 0,
      estadEgresosFallecido: r.estadEgresosFallecido ?? 0,
      estadTraslados: r.estadTraslados ?? 0,
      estadDefunciones: r.estadDefunciones ?? 0,
      estadLe: r.estadLe ?? 0,
      infTbc: r.infTbc ?? 0,
      infHepatitis: r.infHepatitis ?? 0,
      infHiv: r.infHiv ?? 0,
      infLeishmania: r.infLeishmania ?? 0,
      infMalaria: r.infMalaria ?? 0,
      infDengue: r.infDengue ?? 0,
      infCovid: r.infCovid ?? 0,
      infIts: r.infIts ?? 0,
      evLpp: r.evLpp ?? 0,
      evFlebitis: r.evFlebitis ?? 0,
      evCaidas: r.evCaidas ?? 0,
      evFugas: r.evFugas ?? 0,
      evRams: r.evRams ?? 0,
      viaInfusionContinua: r.viaInfusionContinua ?? 0,
      viaVenoclisis: r.viaVenoclisis ?? 0,
      viaCentral: r.viaCentral ?? 0,
      viaCateterPort: r.viaCateterPort ?? 0,
      riesgoLpp: r.riesgoLpp ?? 0,
      riesgoCaida: r.riesgoCaida ?? 0,
      riesgoOtros: r.riesgoOtros ?? 0,
      riesgoSuicidio: r.riesgoSuicidio ?? 0,
      persEnfJefe: r.persEnfJefe ?? 0,
      persEnfAsist: r.persEnfAsist ?? 0,
      persTcas: r.persTcas ?? 0,
    });
    this.actualizarTotalPacientes();
  }

  private resetForm(): void {
    this.form.reset({
      camasTropa: 0,
      camasCapacidad: 0,
      camasInoperativas: 0,
      pacientesTotal: 0,
      depNivelI: 0,
      depNivelII: 0,
      depNivelIII: 0,
      depNivelIV: 0,
      estadIngresos: 0,
      estadEgresosAlta: 0,
      estadEgresosFallecido: 0,
      estadTraslados: 0,
      estadDefunciones: 0,
      estadLe: 0,
      infTbc: 0,
      infHepatitis: 0,
      infHiv: 0,
      infLeishmania: 0,
      infMalaria: 0,
      infDengue: 0,
      infCovid: 0,
      infIts: 0,
      evLpp: 0,
      evFlebitis: 0,
      evCaidas: 0,
      evFugas: 0,
      evRams: 0,
      viaInfusionContinua: 0,
      viaVenoclisis: 0,
      viaCentral: 0,
      viaCateterPort: 0,
      riesgoLpp: 0,
      riesgoCaida: 0,
      riesgoOtros: 0,
      riesgoSuicidio: 0,
      persEnfJefe: 0,
      persEnfAsist: 0,
      persTcas: 0,
    });
    this.actualizarTotalPacientes();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.actualizarTotalPacientes();
    const req: RegistroSupervisionRequest = {
      fecha: this.fechaReporte,
      area: this.area,
      turno: this.turnoSeleccionado(),
      acronimoId: this.acronimo.id,
      ...this.form.value,
    };
    if (!this.mostrarJefeEnTurno()) {
      req.persEnfJefe = 0;
    }
    this.guardando.set(true);
    const id = this.registroId();
    const obs = id ? this.service.actualizar(id, req) : this.service.guardar(req);
    obs.subscribe({
      next: (data) => {
        this.registroId.set(data.id);
        this.tieneDatos.set(true);
        this.auditInfo.set({
          createdBy: data.createdBy ?? undefined,
          updatedBy: data.updatedBy ?? undefined,
          updatedAt: data.updatedAt ?? undefined,
        });
        this.guardando.set(false);
        this.cargarEstadoTurnos();
        this.registrosActualizados.emit();
        if (this.tieneInfectosEnFormulario()) {
          this.notifService.solicitarActualizacion();
        }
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

  mostrarJefeEnTurno(): boolean {
    const cfg = configArea(this.area);
    return cfg.jefeTurnoN || this.turnoSeleccionado() !== 'N';
  }

  tituloArea(): string {
    return configArea(this.area).titulo;
  }

  totalEnfermerasTurno(): number {
    const j = Number(this.form?.get('persEnfJefe')?.value) || 0;
    const a = Number(this.form?.get('persEnfAsist')?.value) || 0;
    return j + a;
  }
}
