export interface InfectoNotificacionItem {
  codigo: string;
  etiqueta: string;
  cantidad: number;
}

export interface NotificacionInfecto {
  id: number;
  registroSupervisionId?: number | null;
  fecha: string;
  area: string;
  turno: string;
  acronimoId: number;
  uuhh: string;
  uuhhdesc?: string | null;
  resumenInfectos: string;
  detalle: InfectoNotificacionItem[];
  leido: boolean;
  createdBy?: string | null;
  createdAt: string;
}

export interface NotificacionInfectoResumen {
  pendientes: number;
  notificaciones: NotificacionInfecto[];
}
