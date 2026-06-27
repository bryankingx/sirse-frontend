import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AreaPacientesReportados,
  PacienteReportado,
  PacienteReportadoLoteRequest,
  TurnoPacienteReportado,
} from '../model/paciente-reportado';

@Injectable({ providedIn: 'root' })
export class PacienteReportadoService {
  private url = `${environment.HOST}/api/pacientes-reportados`;

  constructor(private http: HttpClient) {}

  listar(
    fecha: string,
    area: AreaPacientesReportados = 'MEDICINA',
    turno?: TurnoPacienteReportado
  ): Observable<PacienteReportado[]> {
    let params = new HttpParams().set('fecha', fecha).set('area', area);
    if (turno) params = params.set('turno', turno);
    return this.http.get<PacienteReportado[]>(this.url, { params });
  }

  turnosConDatos(fecha: string, area: AreaPacientesReportados = 'MEDICINA'): Observable<string[]> {
    const params = new HttpParams().set('fecha', fecha).set('area', area);
    return this.http.get<string[]>(`${this.url}/turnos`, { params });
  }

  sincronizar(req: PacienteReportadoLoteRequest): Observable<PacienteReportado[]> {
    return this.http.post<PacienteReportado[]>(`${this.url}/sincronizar`, req);
  }
}
