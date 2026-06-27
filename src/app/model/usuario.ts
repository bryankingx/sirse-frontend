export interface RolResumen {
  id: number;
  nombre: string;
}

export interface Usuario {
  id: number;
  username: string;
  fullname?: string | null;
  enabled: boolean;
  createdAt?: string | null;
  roles: RolResumen[];
  roleIds: number[];
}

export interface UsuarioRequest {
  username: string;
  password?: string | null;
  fullname?: string | null;
  enabled?: boolean | null;
  roleIds: number[];
}
