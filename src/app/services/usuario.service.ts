import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario, UsuarioRequest } from '../model/usuario';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private url = `${environment.HOST}/api/usuarios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.url);
  }

  obtener(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.url}/${id}`);
  }

  crear(req: UsuarioRequest): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, req);
  }

  actualizar(id: number, req: UsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/${id}`, req);
  }

  cambiarPassword(id: number, password: string): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/password`, { password });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
