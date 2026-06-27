import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  signal,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { MaterialModule } from '../../material/material.module';
import { PersonalProgramadoTurnosComponent } from './personal-programado-turnos.component';
import {
  buildPersonalTurnoControls,
  patchPersonalTurnos,
  PERSONAL_PREFIXES_CIRUGIA,
} from '../../model/personal-programado-turnos';
import {
  CirugiaReporteDia,
  CirugiaReporteDiaRequest,
} from '../../model/cirugia-reporte-dia';
import { CirugiaReporteDiaService } from '../../services/cirugia-reporte-dia.service';

@Component({
  selector: 'app-cirugia-reporte-form',
  standalone: true,
  imports: [MaterialModule, PersonalProgramadoTurnosComponent],
  templateUrl: './cirugia-reporte-form.component.html',
  styleUrls: ['./medicina-form.component.css', './complementarios-form.component.css', './cirugia-reporte-form.component.css'],
})
export class CirugiaReporteFormComponent implements OnInit, OnChanges, OnDestroy {
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  form!: FormGroup;
  registroId = signal<number | null>(null);
  tieneDatos = signal(false);
  c1NumProcTotal = signal(0);
  triajeTotal = signal(0);
  auditInfo = signal<{ createdBy?: string; updatedBy?: string; updatedAt?: string } | null>(null);
  cargando = signal(false);
  guardando = signal(false);
  private totalsSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private service: CirugiaReporteDiaService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.cargarRegistro();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.form && changes['fechaReporte'] && !changes['fechaReporte'].firstChange) {
      this.cargarRegistro();
    }
  }

  ngOnDestroy(): void {
    this.totalsSub?.unsubscribe();
  }

  private buildForm(): void {
    const n = [0, [Validators.min(0)]];
    this.form = this.fb.group({
      c1ShockTrauma7am: n,
      c1ShockTraumaM: n,
      c1ShockTraumaT: n,
      c1ShockTraumaN: n,
      c1Topico7am: n,
      c1TopicoM: n,
      c1TopicoT: n,
      c1TopicoN: n,
      c1Rotonda7am: n,
      c1RotondaM: n,
      c1RotondaT: n,
      c1RotondaN: n,
      c1Aislados7am: n,
      c1AisladosM: n,
      c1AisladosT: n,
      c1AisladosN: n,
      c1NumProcM: n,
      c1NumProcT: n,
      c1NumProcN: n,
      triaje7am: n,
      triajeM: n,
      triajeT: n,
      triajeN: n,
      triajeObservacion: [''],
      b02: [''],
      b4OpeProgramadas7am: n,
      b4OpeProgramadasM: n,
      b4OpeProgramadasT: n,
      b4OpeProgramadasN: n,
      b4OpSuspM: n,
      b4OpSuspT: n,
      b4OpSuspN: n,
      b4OpSuspObservacion: [''],
      b4OpEmrgM: n,
      b4OpEmrgT: n,
      b4OpEmrgN: n,
      b4OpEmrgObservacion: [''],
      urpa7am: n,
      urpaM: n,
      urpaT: n,
      urpaN: n,
      urpaObservacion: [''],
      ...buildPersonalTurnoControls(this.fb, 'c1'),
      ...buildPersonalTurnoControls(this.fb, 'triaje'),
      ...buildPersonalTurnoControls(this.fb, 'b02'),
      ...buildPersonalTurnoControls(this.fb, 'b4'),
      ...buildPersonalTurnoControls(this.fb, 'urpa'),
    });

    this.totalsSub = this.form.valueChanges.subscribe(() => this.actualizarTotales());
    this.actualizarTotales();
  }

  private num(key: string): number {
    return Number(this.form.get(key)?.value) || 0;
  }

  private actualizarTotales(): void {
    if (!this.form) return;
    this.c1NumProcTotal.set(
      this.num('c1NumProcM') + this.num('c1NumProcT') + this.num('c1NumProcN')
    );
    this.triajeTotal.set(
      this.num('triaje7am') + this.num('triajeM') + this.num('triajeT') + this.num('triajeN')
    );
  }

  cambiarFecha(ev: Event): void {
    const nueva = (ev.target as HTMLInputElement).value;
    this.fechaReporteChange.emit(nueva);
    this.cargarRegistro(nueva);
  }

  cargarRegistro(fecha = this.fechaReporte): void {
    this.cargando.set(true);
    this.service.buscar(fecha).subscribe({
      next: (data) => {
        if (data) {
          this.patchForm(data);
          this.registroId.set(data.id);
          this.tieneDatos.set(true);
          this.auditInfo.set({
            createdBy: data.createdBy ?? undefined,
            updatedBy: data.updatedBy ?? undefined,
            updatedAt: data.updatedAt ?? undefined,
          });
        } else {
          this.resetForm();
          this.registroId.set(null);
          this.tieneDatos.set(false);
          this.auditInfo.set(null);
        }
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  private patchForm(r: CirugiaReporteDia): void {
    this.form.patchValue({
      c1ShockTrauma7am: r.c1ShockTrauma7am ?? 0,
      c1ShockTraumaM: r.c1ShockTraumaM ?? 0,
      c1ShockTraumaT: r.c1ShockTraumaT ?? 0,
      c1ShockTraumaN: r.c1ShockTraumaN ?? 0,
      c1Topico7am: r.c1Topico7am ?? 0,
      c1TopicoM: r.c1TopicoM ?? 0,
      c1TopicoT: r.c1TopicoT ?? 0,
      c1TopicoN: r.c1TopicoN ?? 0,
      c1Rotonda7am: r.c1Rotonda7am ?? 0,
      c1RotondaM: r.c1RotondaM ?? 0,
      c1RotondaT: r.c1RotondaT ?? 0,
      c1RotondaN: r.c1RotondaN ?? 0,
      c1Aislados7am: r.c1Aislados7am ?? 0,
      c1AisladosM: r.c1AisladosM ?? 0,
      c1AisladosT: r.c1AisladosT ?? 0,
      c1AisladosN: r.c1AisladosN ?? 0,
      c1NumProcM: r.c1NumProcM ?? 0,
      c1NumProcT: r.c1NumProcT ?? 0,
      c1NumProcN: r.c1NumProcN ?? 0,
      triaje7am: r.triaje7am ?? 0,
      triajeM: r.triajeM ?? 0,
      triajeT: r.triajeT ?? 0,
      triajeN: r.triajeN ?? 0,
      triajeObservacion: r.triajeObservacion ?? '',
      b02: r.b02 ?? '',
      b4OpeProgramadas7am: r.b4OpeProgramadas7am ?? 0,
      b4OpeProgramadasM: r.b4OpeProgramadasM ?? 0,
      b4OpeProgramadasT: r.b4OpeProgramadasT ?? 0,
      b4OpeProgramadasN: r.b4OpeProgramadasN ?? 0,
      b4OpSuspM: r.b4OpSuspM ?? 0,
      b4OpSuspT: r.b4OpSuspT ?? 0,
      b4OpSuspN: r.b4OpSuspN ?? 0,
      b4OpSuspObservacion: r.b4OpSuspObservacion ?? '',
      b4OpEmrgM: r.b4OpEmrgM ?? 0,
      b4OpEmrgT: r.b4OpEmrgT ?? 0,
      b4OpEmrgN: r.b4OpEmrgN ?? 0,
      b4OpEmrgObservacion: r.b4OpEmrgObservacion ?? '',
      urpa7am: r.urpa7am ?? 0,
      urpaM: r.urpaM ?? 0,
      urpaT: r.urpaT ?? 0,
      urpaN: r.urpaN ?? 0,
      urpaObservacion: r.urpaObservacion ?? '',
    });
    for (const prefix of PERSONAL_PREFIXES_CIRUGIA) {
      patchPersonalTurnos(this.form, prefix, r);
    }
    this.c1NumProcTotal.set(r.c1NumProcTotal ?? this.c1NumProcTotal());
    this.triajeTotal.set(r.triajeTotal ?? this.triajeTotal());
    this.actualizarTotales();
  }

  private resetForm(): void {
    this.form.reset({
      c1ShockTrauma7am: 0,
      c1ShockTraumaM: 0,
      c1ShockTraumaT: 0,
      c1ShockTraumaN: 0,
      c1Topico7am: 0,
      c1TopicoM: 0,
      c1TopicoT: 0,
      c1TopicoN: 0,
      c1Rotonda7am: 0,
      c1RotondaM: 0,
      c1RotondaT: 0,
      c1RotondaN: 0,
      c1Aislados7am: 0,
      c1AisladosM: 0,
      c1AisladosT: 0,
      c1AisladosN: 0,
      c1NumProcM: 0,
      c1NumProcT: 0,
      c1NumProcN: 0,
      triaje7am: 0,
      triajeM: 0,
      triajeT: 0,
      triajeN: 0,
      triajeObservacion: '',
      b02: '',
      b4OpeProgramadas7am: 0,
      b4OpeProgramadasM: 0,
      b4OpeProgramadasT: 0,
      b4OpeProgramadasN: 0,
      b4OpSuspM: 0,
      b4OpSuspT: 0,
      b4OpSuspN: 0,
      b4OpSuspObservacion: '',
      b4OpEmrgM: 0,
      b4OpEmrgT: 0,
      b4OpEmrgN: 0,
      b4OpEmrgObservacion: '',
      urpa7am: 0,
      urpaM: 0,
      urpaT: 0,
      urpaN: 0,
      urpaObservacion: '',
    });
    for (const prefix of PERSONAL_PREFIXES_CIRUGIA) {
      patchPersonalTurnos(this.form, prefix, {});
    }
    this.actualizarTotales();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const req: CirugiaReporteDiaRequest = {
      fecha: this.fechaReporte,
      c1NumProcTotal: this.c1NumProcTotal(),
      triajeTotal: this.triajeTotal(),
      ...this.form.value,
    };
    this.guardando.set(true);
    const id = this.registroId();
    const obs = id ? this.service.actualizar(id, req) : this.service.guardar(req);
    obs.subscribe({
      next: (data) => {
        this.registroId.set(data.id);
        this.tieneDatos.set(true);
        this.c1NumProcTotal.set(data.c1NumProcTotal ?? this.c1NumProcTotal());
        this.triajeTotal.set(data.triajeTotal ?? this.triajeTotal());
        this.auditInfo.set({
          createdBy: data.createdBy ?? undefined,
          updatedBy: data.updatedBy ?? undefined,
          updatedAt: data.updatedAt ?? undefined,
        });
        this.guardando.set(false);
        this.registrosActualizados.emit();
        this.snack.open(
          id ? 'Complementarios actualizados correctamente' : 'Complementarios guardados correctamente',
          'OK',
          { duration: 3000, panelClass: 'snack-ok' }
        );
      },
      error: () => this.guardando.set(false),
    });
  }
}
