import { ComplementarioPersonalFields } from './personal-programado-turnos';

export interface ComplementarioMedicina extends ComplementarioPersonalFields {
  id: number;
  fecha: string;
  renalTurno1?: number | null;
  renalTurno2?: number | null;
  renalTurno3?: number | null;
  renalTurnoTotal?: number | null;
  atencionAmbA41?: number | null;
  electroplexiasC5?: number | null;
  inyctAmbultC5?: number | null;
  inyctAmbultC5Obs?: string | null;
  ccee?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ComplementarioMedicinaRequest extends ComplementarioPersonalFields {
  fecha: string;
  renalTurno1?: number | null;
  renalTurno2?: number | null;
  renalTurno3?: number | null;
  renalTurnoTotal?: number | null;
  atencionAmbA41?: number | null;
  electroplexiasC5?: number | null;
  inyctAmbultC5?: number | null;
  inyctAmbultC5Obs?: string | null;
  ccee?: string | null;
}
