export interface DashboardResumen {
  registrosSupervision: number;
  registrosAsistencia: number;
  pacientesReportados: number;
  diasConActividad: number;
  unidadesSupervision: number;
}

export interface DashboardSerieDia {
  fecha: string;
  medicina: number;
  cirugia: number;
  asistencia: number;
  pacientes: number;
}

export interface DashboardSupervision {
  medicina: number;
  cirugia: number;
  totalPacientes: number;
  totalCamasCapacidad: number;
  eventosAdversos: number;
  infectos: number;
  evLpp: number;
  evCaidas: number;
  evFlebitis: number;
  evFugas: number;
  evRams: number;
}

export interface DashboardAsistencia {
  programado: number;
  faltas: number;
  descMedico: number;
  licSinGoce: number;
  vacInprevistas: number;
  licGravidez: number;
  otros: number;
}

export interface DashboardUuhhCount {
  uuhh: string;
  total: number;
}

export interface DashboardPacientes {
  total: number;
  turnoM: number;
  turnoT: number;
  turnoN: number;
  topUuhh: DashboardUuhhCount[];
}

export interface DashboardAreas {
  registrosMedicina: number;
  registrosCirugia: number;
  enfProgramadoMedicina: number;
  enfProgramadoCirugia: number;
  tcaProgramadoMedicina: number;
  tcaProgramadoCirugia: number;
  pacientesMedicina: number;
  pacientesCirugia: number;
  eventosMedicina: number;
  eventosCirugia: number;
  diasComplementariosMedicina: number;
  diasComplementariosCirugia: number;
  totalRenalTurnos: number;
  totalTriaje: number;
  totalUrpa: number;
  totalOpB4: number;
}

export interface DashboardData {
  fechaDesde: string;
  fechaHasta: string;
  resumen: DashboardResumen;
  actividadDiaria: DashboardSerieDia[];
  supervision: DashboardSupervision;
  asistencia: DashboardAsistencia;
  pacientes: DashboardPacientes;
  areas: DashboardAreas;
}
