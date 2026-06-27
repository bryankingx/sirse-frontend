import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { CirugiaReporteDia, CirugiaReporteDiaRequest } from '../model/cirugia-reporte-dia';

@Injectable({ providedIn: 'root' })
export class CirugiaReporteDiaService {
  private url = `${environment.HOST}/api/cirugia-reporte-dia`;

  constructor(private http: HttpClient) {}

  buscar(fecha: string): Observable<CirugiaReporteDia | null> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http
      .get<CirugiaReporteDia>(`${this.url}/buscar`, { params, observe: 'response' })
      .pipe(map((res) => (res.status === 204 ? null : res.body)));
  }

  guardar(req: CirugiaReporteDiaRequest): Observable<CirugiaReporteDia> {
    return this.http.post<CirugiaReporteDia>(this.url, req);
  }

  actualizar(id: number, req: CirugiaReporteDiaRequest): Observable<CirugiaReporteDia> {
    return this.http.put<CirugiaReporteDia>(`${this.url}/${id}`, req);
  }
}
