import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  ComplementarioMedicina,
  ComplementarioMedicinaRequest,
} from '../model/complementario-medicina';

@Injectable({ providedIn: 'root' })
export class ComplementarioMedicinaService {
  private url = `${environment.HOST}/api/complementarios-medicina`;

  constructor(private http: HttpClient) {}

  buscar(fecha: string): Observable<ComplementarioMedicina | null> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http
      .get<ComplementarioMedicina>(`${this.url}/buscar`, { params, observe: 'response' })
      .pipe(map((res) => (res.status === 204 ? null : res.body)));
  }

  guardar(req: ComplementarioMedicinaRequest): Observable<ComplementarioMedicina> {
    return this.http.post<ComplementarioMedicina>(this.url, req);
  }

  actualizar(id: number, req: ComplementarioMedicinaRequest): Observable<ComplementarioMedicina> {
    return this.http.put<ComplementarioMedicina>(`${this.url}/${id}`, req);
  }
}
