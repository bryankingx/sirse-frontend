import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Acronimo, AcronimoRequest } from '../model/acronimo';

@Injectable({ providedIn: 'root' })
export class AcronimoService {
  private url = `${environment.HOST}/api/acronimos`;

  constructor(private http: HttpClient) {}

  listar(tipo?: string): Observable<Acronimo[]> {
    const qs = tipo ? `?tipo=${encodeURIComponent(tipo)}` : '';
    return this.http.get<Acronimo[]>(`${this.url}${qs}`);
  }

  obtener(id: number): Observable<Acronimo> {
    return this.http.get<Acronimo>(`${this.url}/${id}`);
  }

  crear(req: AcronimoRequest): Observable<Acronimo> {
    return this.http.post<Acronimo>(this.url, req);
  }

  actualizar(id: number, req: AcronimoRequest): Observable<Acronimo> {
    return this.http.put<Acronimo>(`${this.url}/${id}`, req);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
