import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../material/material.module';
import { Paciente, PacienteRequest } from '../../model/paciente';
import { PacienteService } from '../../services/paciente.service';

@Component({
  selector: 'app-paciente-catalogo-dialog',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './paciente-catalogo-dialog.component.html',
  styleUrls: ['./paciente-catalogo-dialog.component.css', '../admin/admin-page.css'],
})
export class PacienteCatalogoDialogComponent implements OnInit {
  pacientes = signal<Paciente[]>([]);
  cargando = signal(false);
  guardando = signal(false);
  buscar = signal('');
  modoForm = signal<'lista' | 'form'>('lista');
  editando = signal<Paciente | null>(null);
  form!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private service: PacienteService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<PacienteCatalogoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { fechaReferencia?: string }
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      dni: ['', [Validators.required, Validators.maxLength(15)]],
      nombresCompletos: ['', [Validators.required, Validators.maxLength(200)]],
      fechaNacimiento: ['', Validators.required],
      grado: ['', Validators.maxLength(30)],
    });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.service.listar(this.buscar()).subscribe({
      next: (data) => {
        this.pacientes.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.pacientes.set([]);
        this.cargando.set(false);
      },
    });
  }

  onBuscar(ev: Event): void {
    this.buscar.set((ev.target as HTMLInputElement).value);
    this.cargar();
  }

  seleccionar(p: Paciente): void {
    this.ref.close(p);
  }

  nuevo(): void {
    this.editando.set(null);
    this.form.reset({ dni: '', nombresCompletos: '', fechaNacimiento: '', grado: '' });
    this.modoForm.set('form');
  }

  editar(p: Paciente): void {
    this.editando.set(p);
    this.form.reset({
      dni: p.dni,
      nombresCompletos: p.nombresCompletos,
      fechaNacimiento: p.fechaNacimiento,
      grado: p.grado ?? '',
    });
    this.modoForm.set('form');
  }

  volverLista(): void {
    this.modoForm.set('lista');
    this.editando.set(null);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const req: PacienteRequest = {
      dni: String(this.form.value.dni).trim(),
      nombresCompletos: String(this.form.value.nombresCompletos).trim(),
      fechaNacimiento: this.form.value.fechaNacimiento,
      grado: this.form.value.grado ? String(this.form.value.grado).trim() : null,
    };
    this.guardando.set(true);
    const edit = this.editando();
    const op = edit
      ? this.service.actualizar(edit.id, req)
      : this.service.crear(req);

    op.subscribe({
      next: (saved) => {
        this.guardando.set(false);
        this.snack.open(edit ? 'Paciente actualizado' : 'Paciente registrado', 'OK', {
          duration: 2500,
          panelClass: 'snack-ok',
        });
        this.modoForm.set('lista');
        this.editando.set(null);
        this.cargar();
        if (!edit) {
          this.ref.close(saved);
        }
      },
      error: (err) => {
        this.guardando.set(false);
        const msg = err?.error?.message ?? 'No se pudo guardar el paciente';
        this.snack.open(msg, 'OK', { duration: 4000, panelClass: 'snack-warn' });
      },
    });
  }

  eliminar(p: Paciente): void {
    if (!confirm(`¿Eliminar al paciente ${p.nombresCompletos} (DNI ${p.dni})?`)) return;
    this.service.eliminar(p.id).subscribe({
      next: () => {
        this.snack.open('Paciente eliminado', 'OK', { duration: 2500, panelClass: 'snack-ok' });
        this.cargar();
      },
      error: () => {
        this.snack.open('No se pudo eliminar el paciente', 'OK', { duration: 3500 });
      },
    });
  }

  cerrar(): void {
    this.ref.close(null);
  }
}
