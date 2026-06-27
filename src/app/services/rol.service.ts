import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Rol, RolRequest } from '../model/rol';

@Injectable({ providedIn: 'root' })
export class RolService {
  private url = `${environment.HOST}/api/roles`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Rol[]> {
    return this.http.get<Rol[]>(this.url);
  }

  obtener(id: number): Observable<Rol> {
    return this.http.get<Rol>(`${this.url}/${id}`);
  }

  crear(req: RolRequest): Observable<Rol> {
    return this.http.post<Rol>(this.url, req);
  }

  actualizar(id: number, req: RolRequest): Observable<Rol> {
    return this.http.put<Rol>(`${this.url}/${id}`, req);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
