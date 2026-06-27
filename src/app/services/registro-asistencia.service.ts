import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { RegistroAsistencia, RegistroAsistenciaRequest } from '../model/registro-asistencia';
import { ProgramadoSugerido } from '../model/personal-programado-turnos';
import { TurnoSupervision } from '../model/registro-supervision';

@Injectable({ providedIn: 'root' })
export class RegistroAsistenciaService {
  private url = `${environment.HOST}/api/registros-asistencia`;

  constructor(private http: HttpClient) {}

  listar(fecha: string, turno?: TurnoSupervision): Observable<RegistroAsistencia[]> {
    let params = new HttpParams().set('fecha', fecha);
    if (turno) params = params.set('turno', turno);
    return this.http.get<RegistroAsistencia[]>(this.url, { params });
  }

  buscar(
    fecha: string,
    acronimoId: number,
    turno: TurnoSupervision
  ): Observable<RegistroAsistencia | null> {
    const params = new HttpParams()
      .set('fecha', fecha)
      .set('acronimoId', acronimoId)
      .set('turno', turno);
    return this.http
      .get<RegistroAsistencia>(`${this.url}/buscar`, { params, observe: 'response' })
      .pipe(map((res) => (res.status === 204 ? null : res.body)));
  }

  guardar(req: RegistroAsistenciaRequest): Observable<RegistroAsistencia> {
    return this.http.post<RegistroAsistencia>(this.url, req);
  }

  actualizar(id: number, req: RegistroAsistenciaRequest): Observable<RegistroAsistencia> {
    return this.http.put<RegistroAsistencia>(`${this.url}/${id}`, req);
  }

  programadoSugerido(
    fecha: string,
    acronimoUuhh: string,
    turno: TurnoSupervision
  ): Observable<ProgramadoSugerido> {
    const params = new HttpParams()
      .set('fecha', fecha)
      .set('acronimoUuhh', acronimoUuhh)
      .set('turno', turno);
    return this.http.get<ProgramadoSugerido>(`${this.url}/programado-sugerido`, { params });
  }
}
