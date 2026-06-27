import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ResumenEstadistico } from '../model/resumen-estadistico';
import { TurnoSupervision } from '../model/registro-supervision';

@Injectable({ providedIn: 'root' })
export class ResumenEstadisticoService {
  private url = `${environment.HOST}/api/resumen-estadistico`;

  constructor(private http: HttpClient) {}

  obtener(desde: string, hasta: string, turno: TurnoSupervision): Observable<ResumenEstadistico> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta).set('turno', turno);
    return this.http.get<ResumenEstadistico>(this.url, { params });
  }
}
