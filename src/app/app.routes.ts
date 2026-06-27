import { Routes } from '@angular/router';
import { authGuard } from './guard/auth.guard';
import { adminGuard } from './guard/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      {
        path: 'inicio',
        loadComponent: () =>
          import('./pages/inicio/inicio.component').then((m) => m.InicioComponent),
      },
      {
        path: 'admin/usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/admin/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
      {
        path: 'admin/roles',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/admin/roles/roles.component').then((m) => m.RolesComponent),
      },
      {
        path: 'admin/menus',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/admin/menus/menus.component').then((m) => m.MenusComponent),
      },
      {
        path: 'admin/config',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/admin/config/config.component').then((m) => m.ConfigComponent),
      },
      {
        path: 'registro-supervision',
        loadComponent: () =>
          import('./pages/registro-supervision/registro-supervision.component').then(
            (m) => m.RegistroSupervisionComponent
          ),
      },
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
    ],
  },
  { path: '**', redirectTo: '' },
];
