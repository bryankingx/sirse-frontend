export interface Menu {
  id: number;
  nombre: string;
  icono?: string | null;
  ruta?: string | null;
  orden: number;
  parentId?: number | null;
  parentNombre?: string | null;
  enabled: boolean;
  children?: Menu[] | null;
}

export interface MenuRequest {
  nombre: string;
  icono?: string | null;
  ruta?: string | null;
  orden?: number | null;
  parentId?: number | null;
  enabled?: boolean | null;
}
