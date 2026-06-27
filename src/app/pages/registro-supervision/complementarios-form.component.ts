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
import {
  ComplementarioMedicina,
  ComplementarioMedicinaRequest,
} from '../../model/complementario-medicina';
import { ComplementarioMedicinaService } from '../../services/complementario-medicina.service';
import { PersonalProgramadoTurnosComponent } from './personal-programado-turnos.component';
import { buildPersonalTurnoControls, patchPersonalTurnos } from '../../model/personal-programado-turnos';

@Component({
  selector: 'app-complementarios-form',
  standalone: true,
  imports: [MaterialModule, PersonalProgramadoTurnosComponent],
  templateUrl: './complementarios-form.component.html',
  styleUrls: ['./medicina-form.component.css', './complementarios-form.component.css'],
})
export class ComplementariosFormComponent implements OnInit, OnChanges, OnDestroy {
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  form!: FormGroup;
  registroId = signal<number | null>(null);
  tieneDatos = signal(false);
  renalTotal = signal(0);
  auditInfo = signal<{ createdBy?: string; updatedBy?: string; updatedAt?: string } | null>(null);
  cargando = signal(false);
  guardando = signal(false);
  private renalSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private service: ComplementarioMedicinaService,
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
    this.renalSub?.unsubscribe();
  }

  private buildForm(): void {
    const n = [0, [Validators.min(0)]];
    this.form = this.fb.group({
      renalTurno1: n,
      renalTurno2: n,
      renalTurno3: n,
      atencionAmbA41: n,
      electroplexiasC5: n,
      inyctAmbultC5: n,
      inyctAmbultC5Obs: [''],
      ccee: [''],
      ...buildPersonalTurnoControls(this.fb, 'renal'),
      ...buildPersonalTurnoControls(this.fb, 'ccee'),
    });

    this.renalSub = this.form.valueChanges.subscribe(() => this.actualizarTotalRenal());
    this.actualizarTotalRenal();
  }

  private actualizarTotalRenal(): void {
    if (!this.form) return;
    const t1 = Number(this.form.get('renalTurno1')?.value) || 0;
    const t2 = Number(this.form.get('renalTurno2')?.value) || 0;
    const t3 = Number(this.form.get('renalTurno3')?.value) || 0;
    this.renalTotal.set(t1 + t2 + t3);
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

  private patchForm(r: ComplementarioMedicina): void {
    this.form.patchValue({
      renalTurno1: r.renalTurno1 ?? 0,
      renalTurno2: r.renalTurno2 ?? 0,
      renalTurno3: r.renalTurno3 ?? 0,
      atencionAmbA41: r.atencionAmbA41 ?? 0,
      electroplexiasC5: r.electroplexiasC5 ?? 0,
      inyctAmbultC5: r.inyctAmbultC5 ?? 0,
      inyctAmbultC5Obs: r.inyctAmbultC5Obs ?? '',
      ccee: r.ccee ?? '',
    });
    patchPersonalTurnos(this.form, 'renal', r);
    patchPersonalTurnos(this.form, 'ccee', r);
    this.actualizarTotalRenal();
  }

  private resetForm(): void {
    this.form.reset({
      renalTurno1: 0,
      renalTurno2: 0,
      renalTurno3: 0,
      atencionAmbA41: 0,
      electroplexiasC5: 0,
      inyctAmbultC5: 0,
      inyctAmbultC5Obs: '',
      ccee: '',
    });
    patchPersonalTurnos(this.form, 'renal', {});
    patchPersonalTurnos(this.form, 'ccee', {});
    this.actualizarTotalRenal();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const req: ComplementarioMedicinaRequest = {
      fecha: this.fechaReporte,
      renalTurnoTotal: this.renalTotal(),
      ...this.form.value,
    };
    this.guardando.set(true);
    const id = this.registroId();
    const obs = id ? this.service.actualizar(id, req) : this.service.guardar(req);
    obs.subscribe({
      next: (data) => {
        this.registroId.set(data.id);
        this.tieneDatos.set(true);
        this.renalTotal.set(data.renalTurnoTotal ?? this.renalTotal());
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
