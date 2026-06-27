import { Component, Inject, OnInit, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../../material/material.module';
import { Acronimo, AcronimoRequest } from '../../../model/acronimo';
import { AcronimoService } from '../../../services/acronimo.service';

@Component({
  selector: 'app-config',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './config.component.html',
  styleUrls: ['../admin-page.css'],
})
export class ConfigComponent implements OnInit {
  acronimos = signal<Acronimo[]>([]);
  filtro = signal<string>('');
  cargando = signal<boolean>(false);
  columnas = ['num', 'uuhh', 'uuhhdesc', 'tipo', 'acciones'];

  filtrados = computed(() => {
    const q = this.filtro().trim().toLowerCase();
    if (!q) return this.acronimos();
    return this.acronimos().filter(
      (a) =>
        (a.uuhh ?? '').toLowerCase().includes(q) ||
        (a.uuhhdesc ?? '').toLowerCase().includes(q) ||
        (a.tipo ?? '').toLowerCase().includes(q)
    );
  });

  constructor(
    private service: AcronimoService,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.service.listar().subscribe({
      next: (data) => {
        this.acronimos.set(data);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  buscar(ev: Event): void {
    this.filtro.set((ev.target as HTMLInputElement).value);
  }

  nuevo(): void {
    this.abrir(null);
  }

  editar(a: Acronimo): void {
    this.abrir(a);
  }

  private abrir(acronimo: Acronimo | null): void {
    const ref = this.dialog.open(AcronimoDialogComponent, {
      width: '500px',
      maxWidth: '95vw',
      data: { acronimo },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) this.cargar();
    });
  }

  eliminar(a: Acronimo): void {
    if (!confirm(`¿Eliminar el acrónimo "${a.uuhh}"?`)) return;
    this.service.eliminar(a.id).subscribe({
      next: () => {
        this.snack.open('Acrónimo eliminado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.cargar();
      },
    });
  }
}

@Component({
  selector: 'app-acronimo-dialog',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './acronimo-dialog.component.html',
  styleUrls: ['../admin-page.css'],
})
export class AcronimoDialogComponent {
  form: FormGroup;
  esNuevo: boolean;
  guardando = false;

  constructor(
    private fb: FormBuilder,
    private service: AcronimoService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<AcronimoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { acronimo: Acronimo | null }
  ) {
    const a = data.acronimo;
    this.esNuevo = !a;
    this.form = this.fb.group({
      num: [a?.num ?? null],
      uuhh: [a?.uuhh ?? '', [Validators.required]],
      uuhhdesc: [a?.uuhhdesc ?? ''],
      tipo: [a?.tipo ?? ''],
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando = true;
    const req: AcronimoRequest = this.form.value;
    const obs = this.esNuevo
      ? this.service.crear(req)
      : this.service.actualizar(this.data.acronimo!.id, req);
    obs.subscribe({
      next: () => {
        this.snack.open('Acrónimo guardado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.ref.close(true);
      },
      error: () => (this.guardando = false),
    });
  }

  cerrar(): void {
    this.ref.close(false);
  }
}
