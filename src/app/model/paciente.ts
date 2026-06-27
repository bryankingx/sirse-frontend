export interface Paciente {
  id: number;
  dni: string;
  nombresCompletos: string;
  fechaNacimiento: string;
  grado?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface PacienteRequest {
  dni: string;
  nombresCompletos: string;
  fechaNacimiento: string;
  grado?: string | null;
}

export function calcularEdad(fechaNacimiento: string, fechaReferencia: string): number {
  if (!fechaNacimiento || !fechaReferencia) return 0;
  const nac = new Date(fechaNacimiento + 'T00:00:00');
  const ref = new Date(fechaReferencia + 'T00:00:00');
  let edad = ref.getFullYear() - nac.getFullYear();
  const m = ref.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < nac.getDate())) {
    edad--;
  }
  return Math.max(edad, 0);
}
