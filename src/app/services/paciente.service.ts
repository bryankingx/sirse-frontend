import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Paciente, PacienteRequest } from '../model/paciente';

@Injectable({ providedIn: 'root' })
export class PacienteService {
  private url = `${environment.HOST}/api/pacientes`;

  constructor(private http: HttpClient) {}

  listar(buscar?: string): Observable<Paciente[]> {
    let params = new HttpParams();
    if (buscar?.trim()) {
      params = params.set('buscar', buscar.trim());
    }
    return this.http.get<Paciente[]>(this.url, { params });
  }

  obtener(id: number): Observable<Paciente> {
    return this.http.get<Paciente>(`${this.url}/${id}`);
  }

  crear(req: PacienteRequest): Observable<Paciente> {
    return this.http.post<Paciente>(this.url, req);
  }

  actualizar(id: number, req: PacienteRequest): Observable<Paciente> {
    return this.http.put<Paciente>(`${this.url}/${id}`, req);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
