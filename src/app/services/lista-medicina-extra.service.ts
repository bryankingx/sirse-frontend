import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AreaExtraSupervision,
  CoberturaAusentismoItem,
  CoberturaAusentismoLote,
  ListaMedicinaModulo,
  MotivoAusentismoItem,
  MotivoAusentismoLote,
  RrhhDemandaItem,
  RrhhDemandaLote,
} from '../model/lista-medicina-extra';
import { TurnoSupervision } from '../model/registro-supervision';

type ItemType = MotivoAusentismoItem | RrhhDemandaItem | CoberturaAusentismoItem;
type LoteType = MotivoAusentismoLote | RrhhDemandaLote | CoberturaAusentismoLote;

const API_PATHS: Record<ListaMedicinaModulo, string> = {
  motivo: '/api/motivo-ausentismo',
  demanda: '/api/rrhh-demanda-ausentismo',
  cobertura: '/api/cobertura-ausentismo',
};

@Injectable({ providedIn: 'root' })
export class ListaMedicinaExtraService {
  constructor(private http: HttpClient) {}

  listar(
    modulo: ListaMedicinaModulo,
    fecha: string,
    turno: TurnoSupervision,
    area: AreaExtraSupervision = 'MEDICINA'
  ): Observable<ItemType[]> {
    const params = new HttpParams().set('fecha', fecha).set('turno', turno).set('area', area);
    return this.http.get<ItemType[]>(`${environment.HOST}${API_PATHS[modulo]}`, { params });
  }

  turnosConDatos(
    modulo: ListaMedicinaModulo,
    fecha: string,
    area: AreaExtraSupervision = 'MEDICINA'
  ): Observable<string[]> {
    const params = new HttpParams().set('fecha', fecha).set('area', area);
    return this.http.get<string[]>(`${environment.HOST}${API_PATHS[modulo]}/turnos`, { params });
  }

  sincronizar(modulo: ListaMedicinaModulo, req: LoteType): Observable<ItemType[]> {
    return this.http.post<ItemType[]>(`${environment.HOST}${API_PATHS[modulo]}/sincronizar`, req);
  }
}
