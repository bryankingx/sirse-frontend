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
import { Rol } from '../../../model/rol';
import { Usuario, UsuarioRequest } from '../../../model/usuario';
import { RolService } from '../../../services/rol.service';
import { UsuarioService } from '../../../services/usuario.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './usuarios.component.html',
  styleUrls: ['../admin-page.css'],
})
export class UsuariosComponent implements OnInit {
  usuarios = signal<Usuario[]>([]);
  roles = signal<Rol[]>([]);
  cargando = signal<boolean>(false);
  columnas = ['username', 'fullname', 'roles', 'estado', 'acciones'];

  constructor(
    private service: UsuarioService,
    private rolService: RolService,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ usuarios: this.service.listar(), roles: this.rolService.listar() }).subscribe({
      next: ({ usuarios, roles }) => {
        this.usuarios.set(usuarios);
        this.roles.set(roles);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  nuevo(): void {
    this.abrir(null);
  }

  editar(u: Usuario): void {
    this.abrir(u);
  }

  private abrir(usuario: Usuario | null): void {
    const ref = this.dialog.open(UsuarioDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      data: { usuario, roles: this.roles() },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) this.cargar();
    });
  }

  eliminar(u: Usuario): void {
    if (!confirm(`¿Eliminar el usuario "${u.username}"?`)) return;
    this.service.eliminar(u.id).subscribe({
      next: () => {
        this.snack.open('Usuario eliminado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.cargar();
      },
    });
  }
}

@Component({
  selector: 'app-usuario-dialog',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './usuario-dialog.component.html',
  styleUrls: ['../admin-page.css'],
})
export class UsuarioDialogComponent {
  form: FormGroup;
  esNuevo: boolean;
  guardando = false;
  ocultarPass = true;

  constructor(
    private fb: FormBuilder,
    private service: UsuarioService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<UsuarioDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { usuario: Usuario | null; roles: Rol[] }
  ) {
    const u = data.usuario;
    this.esNuevo = !u;
    this.form = this.fb.group({
      username: [u?.username ?? '', [Validators.required]],
      fullname: [u?.fullname ?? ''],
      password: ['', this.esNuevo ? [Validators.required, Validators.minLength(4)] : [Validators.minLength(4)]],
      enabled: [u ? u.enabled : true],
      roleIds: [u?.roleIds ?? []],
    });
  }

  toUpper(): void {
    const v = this.form.get('username')?.value;
    if (v) this.form.get('username')?.setValue(String(v).toUpperCase(), { emitEvent: false });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando = true;
    const raw = this.form.value;
    const req: UsuarioRequest = {
      username: raw.username,
      fullname: raw.fullname,
      enabled: raw.enabled,
      roleIds: raw.roleIds,
      password: raw.password ? raw.password : null,
    };
    const obs = this.esNuevo
      ? this.service.crear(req)
      : this.service.actualizar(this.data.usuario!.id, req);
    obs.subscribe({
      next: () => {
        this.snack.open('Usuario guardado', 'OK', { duration: 3000, panelClass: 'snack-ok' });
        this.ref.close(true);
      },
      error: () => (this.guardando = false),
    });
  }

  cerrar(): void {
    this.ref.close(false);
  }
}
