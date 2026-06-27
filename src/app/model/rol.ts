import { Menu } from './menu';

export interface Rol {
  id: number;
  nombre: string;
  descripcion?: string | null;
  enabled: boolean;
  menus: Menu[];
  menuIds: number[];
}

export interface RolRequest {
  nombre: string;
  descripcion?: string | null;
  enabled?: boolean | null;
  menuIds: number[];
}
