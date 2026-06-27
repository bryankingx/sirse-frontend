import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../../material/material.module';
import { Menu, MenuRequest } from '../../../model/menu';
import { MenuService } from '../../../services/menu.service';

@Component({
  selector: 'app-menus',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './menus.component.html',
  styleUrls: ['../admin-page.css'],
})
export class MenusComponent implements OnInit {
  menus = signal<Menu[]>([]);
  cargando = signal<boolean>(false);
  columnas = ['nombre', 'ruta', 'icono', 'padre', 'orden', 'estado', 'acciones'];

  constructor(
    private service: MenuService,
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
        this.menus.set(data);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  nuevo(): void {
    this.abrir(null);
  }

  editar(m: Menu): void {
    this.abrir(m);
  }

  private abrir(menu: Menu | null): void {
    const ref = this.dialog.open(MenuDialogComponent, {
      width: '480px',
      maxWidth: '95vw',
      data: { menu, menus: this.menus() },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) this.cargar();
    });
  }

  eliminar(m: Menu): void {
    if (!confirm(`¿Eliminar el menú "${m.nombre}"?`)) return;
    this.service.eliminar(m.id).subscribe({
      next: () => {
        this.snack.open('Menú eliminado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.cargar();
      },
    });
  }
}

@Component({
  selector: 'app-menu-dialog',
  standalone: true,
  imports: [MaterialModule],
  template: `
    <div class="dlg">
      <div class="dlg-header">
        <div class="dlg-icon"><mat-icon>{{ form.value.icono || 'menu' }}</mat-icon></div>
        <div>
          <h2>{{ esNuevo ? 'Nuevo menú' : 'Editar menú' }}</h2>
          <p class="dlg-sub">Ítem de navegación del sistema.</p>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="guardar()">
        <div class="dlg-body">
          <div class="section-label"><mat-icon>info</mat-icon> Datos generales</div>

          <mat-form-field appearance="outline" class="full">
            <mat-label>Nombre</mat-label>
            <mat-icon matPrefix>label</mat-icon>
            <input matInput formControlName="nombre" />
            <mat-error *ngIf="form.controls['nombre'].hasError('required')">El nombre es obligatorio</mat-error>
          </mat-form-field>

          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>Icono (Material)</mat-label>
              <input matInput formControlName="icono" placeholder="ej. dashboard" />
              <mat-icon matSuffix>{{ form.value.icono || 'help_outline' }}</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" style="max-width: 130px">
              <mat-label>Orden</mat-label>
              <input matInput type="number" formControlName="orden" />
            </mat-form-field>
          </div>
          <div class="field-hint">
            Usa nombres de iconos de Material (ej. <strong>people</strong>, <strong>settings</strong>, <strong>assignment</strong>).
          </div>

          <div class="section-label"><mat-icon>account_tree</mat-icon> Navegación</div>

          <mat-form-field appearance="outline" class="full">
            <mat-label>Ruta</mat-label>
            <mat-icon matPrefix>link</mat-icon>
            <input matInput formControlName="ruta" placeholder="/admin/usuarios" />
          </mat-form-field>
          <div class="field-hint">Déjala vacía si es un grupo que solo contiene submenús.</div>

          <mat-form-field appearance="outline" class="full">
            <mat-label>Menú padre (opcional)</mat-label>
            <mat-icon matPrefix>subdirectory_arrow_right</mat-icon>
            <mat-select formControlName="parentId">
              <mat-option [value]="null">— Ninguno (nivel superior) —</mat-option>
              @for (p of padresDisponibles; track p.id) {
                <mat-option [value]="p.id">{{ p.nombre }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <div class="toggle-row">
            <div class="toggle-text">
              <span class="t">Habilitado</span>
              <span class="s">Si está desactivado no aparecerá en el menú lateral.</span>
            </div>
            <div class="spacer"></div>
            <mat-slide-toggle formControlName="enabled" color="primary"></mat-slide-toggle>
          </div>
        </div>

        <div class="dlg-actions">
          <button mat-flat-button type="button" class="btn-cerrar" (click)="cerrar()">Cancelar</button>
          <button mat-flat-button type="submit" class="btn-primary" [disabled]="form.invalid || guardando">
            <mat-icon>save</mat-icon>
            {{ guardando ? 'Guardando...' : 'Guardar' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styleUrls: ['../admin-page.css'],
})
export class MenuDialogComponent {
  form: FormGroup;
  esNuevo: boolean;
  guardando = false;
  padresDisponibles: Menu[];

  constructor(
    private fb: FormBuilder,
    private service: MenuService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<MenuDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { menu: Menu | null; menus: Menu[] }
  ) {
    const m = data.menu;
    this.esNuevo = !m;
    this.padresDisponibles = data.menus.filter((x) => !x.parentId && (!m || x.id !== m.id));
    this.form = this.fb.group({
      nombre: [m?.nombre ?? '', [Validators.required]],
      icono: [m?.icono ?? ''],
      ruta: [m?.ruta ?? ''],
      orden: [m?.orden ?? 0],
      parentId: [m?.parentId ?? null],
      enabled: [m ? m.enabled : true],
    });
  }

  guardar(): void {
    if (this.form.invalid) return;
    this.guardando = true;
    const req: MenuRequest = this.form.value;
    const obs = this.esNuevo
      ? this.service.crear(req)
      : this.service.actualizar(this.data.menu!.id, req);
    obs.subscribe({
      next: () => {
        this.snack.open('Menú guardado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.ref.close(true);
      },
      error: () => (this.guardando = false),
    });
  }

  cerrar(): void {
    this.ref.close(false);
  }
}
