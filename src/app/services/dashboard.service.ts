import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DashboardData } from '../model/dashboard';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private url = `${environment.HOST}/api/dashboard`;

  constructor(private http: HttpClient) {}

  obtener(desde: string, hasta: string): Observable<DashboardData> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta);
    return this.http.get<DashboardData>(this.url, { params });
  }
}
