import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificacionInfecto, NotificacionInfectoResumen } from '../model/notificacion-infecto';

@Injectable({ providedIn: 'root' })
export class NotificacionInfectoService {
  private url = `${environment.HOST}/api/notificaciones-infectos`;
  private readonly refresh$ = new Subject<void>();

  constructor(private http: HttpClient) {}

  onRefresh(): Observable<void> {
    return this.refresh$.asObservable();
  }

  solicitarActualizacion(): void {
    this.refresh$.next();
  }

  listar(): Observable<NotificacionInfectoResumen> {
    return this.http.get<NotificacionInfectoResumen>(this.url);
  }

  marcarLeida(id: number): Observable<NotificacionInfecto> {
    return this.http.post<NotificacionInfecto>(`${this.url}/${id}/leer`, {});
  }
}
