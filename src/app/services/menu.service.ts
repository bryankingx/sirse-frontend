import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Menu, MenuRequest } from '../model/menu';

@Injectable({ providedIn: 'root' })
export class MenuService {
  private url = `${environment.HOST}/api/menus`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Menu[]> {
    return this.http.get<Menu[]>(this.url);
  }

  tree(): Observable<Menu[]> {
    return this.http.get<Menu[]>(`${this.url}/tree`);
  }

  obtener(id: number): Observable<Menu> {
    return this.http.get<Menu>(`${this.url}/${id}`);
  }

  crear(req: MenuRequest): Observable<Menu> {
    return this.http.post<Menu>(this.url, req);
  }

  actualizar(id: number, req: MenuRequest): Observable<Menu> {
    return this.http.put<Menu>(`${this.url}/${id}`, req);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
