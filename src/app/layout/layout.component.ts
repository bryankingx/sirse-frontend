import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MaterialModule } from '../material/material.module';
import { NotificacionInfecto } from '../model/notificacion-infecto';
import { AuthService } from '../services/auth.service';
import { NotificacionInfectoService } from '../services/notificacion-infecto.service';
import { Menu } from '../model/menu';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MaterialModule],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css',
})
export class LayoutComponent implements OnInit, OnDestroy {
  menus = signal<Menu[]>([]);
  expanded = signal<Set<number>>(new Set<number>());
  collapsed = signal<boolean>(false);
  notificaciones = signal<NotificacionInfecto[]>([]);
  pendientes = signal(0);
  cargandoNotificaciones = signal(false);
  user: { username: string; fullname: string } | null = null;
  private subs = new Subscription();

  constructor(
    private auth: AuthService,
    private notifService: NotificacionInfectoService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.user = this.auth.currentUser();
    const menus = this.auth.menus();
    this.menus.set(menus);
    const open = new Set<number>();
    menus.forEach((m) => {
      if (m.children && m.children.length) open.add(m.id);
    });
    this.expanded.set(open);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.collapsed.set(true);
    }

    this.cargarNotificaciones();
    this.subs.add(this.notifService.onRefresh().subscribe(() => this.cargarNotificaciones()));
    this.subs.add(interval(60000).subscribe(() => this.cargarNotificaciones()));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  cargarNotificaciones(): void {
    this.cargandoNotificaciones.set(true);
    this.notifService.listar().subscribe({
      next: (data) => {
        this.notificaciones.set(data.notificaciones ?? []);
        this.pendientes.set(data.pendientes ?? 0);
        this.cargandoNotificaciones.set(false);
      },
      error: () => {
        this.notificaciones.set([]);
        this.pendientes.set(0);
        this.cargandoNotificaciones.set(false);
      },
    });
  }

  abrirNotificacion(n: NotificacionInfecto): void {
    const ir = (): void => {
      this.router.navigate(['/registro-supervision'], {
        queryParams: {
          area: n.area,
          acronimoId: n.acronimoId,
          turno: n.turno,
          fecha: n.fecha,
          seccion: 'infectos',
        },
      });
    };

    if (n.leido) {
      ir();
      return;
    }

    this.notifService.marcarLeida(n.id).subscribe({
      next: () => {
        this.cargarNotificaciones();
        ir();
      },
      error: () => ir(),
    });
  }

  turnoEtiqueta(turno: string): string {
    if (turno === 'M') return 'Mañana';
    if (turno === 'T') return 'Tarde';
    if (turno === 'N') return 'Noche';
    return turno;
  }

  areaEtiqueta(area: string): string {
    if (area === 'MEDICINA') return 'Medicina';
    if (area === 'CIRUGIA') return 'Cirugía';
    return area;
  }

  toggleGroup(id: number): void {
    const set = new Set(this.expanded());
    if (set.has(id)) set.delete(id);
    else set.add(id);
    this.expanded.set(set);
  }

  isExpanded(id: number): boolean {
    return this.expanded().has(id);
  }

  toggleSidebar(): void {
    this.collapsed.set(!this.collapsed());
  }

  cerrarSidebarMovil(): void {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.collapsed.set(true);
    }
  }

  initials(): string {
    const name = this.user?.fullname || this.user?.username || '';
    const parts = name.trim().split(/\s+/);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  logout(): void {
    this.auth.logout();
  }
}
