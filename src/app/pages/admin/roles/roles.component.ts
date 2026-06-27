import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { MaterialModule } from '../../../material/material.module';
import { Menu } from '../../../model/menu';
import { Rol, RolRequest } from '../../../model/rol';
import { MenuService } from '../../../services/menu.service';
import { RolService } from '../../../services/rol.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './roles.component.html',
  styleUrls: ['../admin-page.css'],
})
export class RolesComponent implements OnInit {
  roles = signal<Rol[]>([]);
  menus = signal<Menu[]>([]);
  cargando = signal<boolean>(false);
  columnas = ['nombre', 'descripcion', 'menus', 'estado', 'acciones'];

  constructor(
    private service: RolService,
    private menuService: MenuService,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ roles: this.service.listar(), menus: this.menuService.listar() }).subscribe({
      next: ({ roles, menus }) => {
        this.roles.set(roles);
        this.menus.set(menus);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  nuevo(): void {
    this.abrir(null);
  }

  editar(r: Rol): void {
    this.abrir(r);
  }

  private abrir(rol: Rol | null): void {
    const ref = this.dialog.open(RolDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: { rol, menus: this.menus() },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) this.cargar();
    });
  }

  eliminar(r: Rol): void {
    if (!confirm(`¿Eliminar el rol "${r.nombre}"?`)) return;
    this.service.eliminar(r.id).subscribe({
      next: () => {
        this.snack.open('Rol eliminado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.cargar();
      },
    });
  }
}

interface MenuGroup {
  parent: Menu | null;
  items: Menu[];
}

@Component({
  selector: 'app-rol-dialog',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './rol-dialog.component.html',
  styleUrls: ['../admin-page.css'],
})
export class RolDialogComponent {
  form: FormGroup;
  esNuevo: boolean;
  guardando = false;
  grupos: MenuGroup[] = [];
  seleccion = new Set<number>();

  constructor(
    private fb: FormBuilder,
    private service: RolService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<RolDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { rol: Rol | null; menus: Menu[] }
  ) {
    const r = data.rol;
    this.esNuevo = !r;
    this.form = this.fb.group({
      nombre: [r?.nombre ?? '', [Validators.required]],
      descripcion: [r?.descripcion ?? ''],
      enabled: [r ? r.enabled : true],
    });
    (r?.menuIds ?? []).forEach((id) => this.seleccion.add(id));
    this.construirGrupos(data.menus);
  }

  private construirGrupos(menus: Menu[]): void {
    const padres = menus.filter((m) => !m.parentId);
    const sueltos: Menu[] = [];
    const grupos: MenuGroup[] = [];

    padres.forEach((p) => {
      const hijos = menus.filter((m) => m.parentId === p.id);
      if (hijos.length) {
        grupos.push({ parent: p, items: hijos });
      } else {
        sueltos.push(p);
      }
    });

    if (sueltos.length) grupos.unshift({ parent: null, items: sueltos });
    this.grupos = grupos;
  }

  toggle(id: number): void {
    if (this.seleccion.has(id)) this.seleccion.delete(id);
    else this.seleccion.add(id);
  }

  isChecked(id: number): boolean {
    return this.seleccion.has(id);
  }

  toggleGrupo(g: MenuGroup, checked: boolean): void {
    if (g.parent) {
      if (checked) this.seleccion.add(g.parent.id);
      else this.seleccion.delete(g.parent.id);
    }
    g.items.forEach((i) => (checked ? this.seleccion.add(i.id) : this.seleccion.delete(i.id)));
  }

  guardar(): void {
    if (this.form.invalid) return;
    this.guardando = true;
    const req: RolRequest = {
      ...this.form.value,
      menuIds: Array.from(this.seleccion),
    };
    const obs = this.esNuevo
      ? this.service.crear(req)
      : this.service.actualizar(this.data.rol!.id, req);
    obs.subscribe({
      next: () => {
        this.snack.open('Rol guardado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.ref.close(true);
      },
      error: () => (this.guardando = false),
    });
  }

  cerrar(): void {
    this.ref.close(false);
  }
}
