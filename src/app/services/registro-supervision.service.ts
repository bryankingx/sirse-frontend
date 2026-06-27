import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  AreaSupervision,
  RegistroSupervision,
  RegistroSupervisionRequest,
  TurnoSupervision,
} from '../model/registro-supervision';

@Injectable({ providedIn: 'root' })
export class RegistroSupervisionService {
  private url = `${environment.HOST}/api/registros-supervision`;

  constructor(private http: HttpClient) {}

  listar(fecha: string, area: AreaSupervision, turno?: TurnoSupervision): Observable<RegistroSupervision[]> {
    let params = new HttpParams().set('fecha', fecha).set('area', area);
    if (turno) params = params.set('turno', turno);
    return this.http.get<RegistroSupervision[]>(this.url, { params });
  }

  buscar(
    fecha: string,
    area: AreaSupervision,
    acronimoId: number,
    turno: TurnoSupervision
  ): Observable<RegistroSupervision | null> {
    const params = new HttpParams()
      .set('fecha', fecha)
      .set('area', area)
      .set('acronimoId', acronimoId)
      .set('turno', turno);
    return this.http
      .get<RegistroSupervision>(`${this.url}/buscar`, { params, observe: 'response' })
      .pipe(map((res) => (res.status === 204 ? null : res.body)));
  }

  guardar(req: RegistroSupervisionRequest): Observable<RegistroSupervision> {
    return this.http.post<RegistroSupervision>(this.url, req);
  }

  actualizar(id: number, req: RegistroSupervisionRequest): Observable<RegistroSupervision> {
    return this.http.put<RegistroSupervision>(`${this.url}/${id}`, req);
  }
}
