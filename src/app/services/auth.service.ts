import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Menu } from '../model/menu';

export interface LoginResponse {
  access_token: string;
  username: string;
  fullname: string;
  expiresInSeconds: number;
  roles: string[];
  menus: Menu[];
}

const MENUS_KEY = 'sirse_menus';
const ROLES_KEY = 'sirse_roles';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private url = `${environment.HOST}/api/auth`;

  constructor(private http: HttpClient, private router: Router) {}

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.url}/login`, { username, password })
      .pipe(
        tap((res) => {
          sessionStorage.setItem(environment.TOKEN_NAME, res.access_token);
          sessionStorage.setItem(
            environment.USER_NAME,
            JSON.stringify({ username: res.username, fullname: res.fullname })
          );
          sessionStorage.setItem(ROLES_KEY, JSON.stringify(res.roles ?? []));
          sessionStorage.setItem(MENUS_KEY, JSON.stringify(res.menus ?? []));
        })
      );
  }

  logout(): void {
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

  isLogged(): boolean {
    return !!sessionStorage.getItem(environment.TOKEN_NAME);
  }

  currentUser(): { username: string; fullname: string } | null {
    const raw = sessionStorage.getItem(environment.USER_NAME);
    return raw ? JSON.parse(raw) : null;
  }

  menus(): Menu[] {
    const raw = sessionStorage.getItem(MENUS_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  roles(): string[] {
    const raw = sessionStorage.getItem(ROLES_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  hasRole(rol: string): boolean {
    return this.roles().includes(rol);
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }
}
