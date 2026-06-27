import { Component, HostListener, OnInit, signal } from '@angular/core';
import { ApexChart, ApexOptions, ApexResponsive } from 'ng-apexcharts';
import { MaterialModule } from '../../material/material.module';
import { DashboardData } from '../../model/dashboard';
import { AuthService } from '../../services/auth.service';
import { DashboardService } from '../../services/dashboard.service';

type PresetRango = '7d' | '30d' | 'mes' | null;

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit {
  user = this.auth.currentUser();
  roles = this.auth.roles();

  fechaDesde = signal(this.haceDias(6));
  fechaHasta = signal(this.hoy());
  presetActivo = signal<PresetRango>('7d');
  cargando = signal(false);
  dashboard = signal<DashboardData | null>(null);

  chartActividad = signal<Partial<ApexOptions>>({});
  chartAreas = signal<Partial<ApexOptions>>({});
  chartPacientesTurno = signal<Partial<ApexOptions>>({});
  chartEventos = signal<Partial<ApexOptions>>({});
  chartAsistencia = signal<Partial<ApexOptions>>({});
  chartTopUuhh = signal<Partial<ApexOptions>>({});
  chartPersonalAreas = signal<Partial<ApexOptions>>({});
  chartPacientesAreas = signal<Partial<ApexOptions>>({});
  chartComplementarios = signal<Partial<ApexOptions>>({});

  private resizeTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private auth: AuthService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.cargarDashboard();
  }

  @HostListener('window:resize')
  onResize(): void {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      const d = this.dashboard();
      if (d) this.actualizarCharts(d);
    }, 200);
  }

  aplicarRango(): void {
    this.presetActivo.set(null);
    this.cargarDashboard();
  }

  preset7d(): void {
    this.fechaDesde.set(this.haceDias(6));
    this.fechaHasta.set(this.hoy());
    this.presetActivo.set('7d');
    this.cargarDashboard();
  }

  preset30d(): void {
    this.fechaDesde.set(this.haceDias(29));
    this.fechaHasta.set(this.hoy());
    this.presetActivo.set('30d');
    this.cargarDashboard();
  }

  presetMes(): void {
    const hoy = new Date();
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    this.fechaDesde.set(this.toIso(inicio));
    this.fechaHasta.set(this.hoy());
    this.presetActivo.set('mes');
    this.cargarDashboard();
  }

  cambiarDesde(ev: Event): void {
    this.fechaDesde.set((ev.target as HTMLInputElement).value);
  }

  cambiarHasta(ev: Event): void {
    this.fechaHasta.set((ev.target as HTMLInputElement).value);
  }

  cargarDashboard(): void {
    this.cargando.set(true);
    this.dashboardService.obtener(this.fechaDesde(), this.fechaHasta()).subscribe({
      next: (data) => {
        this.dashboard.set(data);
        this.actualizarCharts(data);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  private actualizarCharts(d: DashboardData): void {
    const labels = d.actividadDiaria.map((x) => this.fmtCorta(x.fecha));
    const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const manyDays = labels.length > 14;

    this.chartActividad.set({
      chart: this.chartBase('area', mobile ? 360 : 320),
      colors: ['#0047ff', '#c9a84c', '#16a34a', '#7c3aed'],
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
      series: [
        { name: 'Medicina', data: d.actividadDiaria.map((x) => x.medicina) },
        { name: 'Cirugía', data: d.actividadDiaria.map((x) => x.cirugia) },
        { name: 'Asistencia', data: d.actividadDiaria.map((x) => x.asistencia) },
        { name: 'Pacientes', data: d.actividadDiaria.map((x) => x.pacientes) },
      ],
      xaxis: {
        categories: labels,
        tickAmount: manyDays ? (mobile ? 6 : 10) : undefined,
        labels: {
          rotate: mobile ? -65 : manyDays ? -45 : 0,
          rotateAlways: manyDays,
          hideOverlappingLabels: true,
          trim: true,
          style: { fontSize: mobile ? '9px' : '11px' },
        },
      },
      yaxis: { labels: { formatter: (v) => Math.round(v).toString() } },
      legend: { position: mobile ? 'bottom' : 'top', horizontalAlign: 'center' },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
      grid: { borderColor: '#e5e7eb', padding: { left: 8, right: 8, bottom: mobile ? 8 : 0 } },
      responsive: this.responsiveChart(320, 380),
    });

    this.chartAreas.set({
      chart: this.chartBase('donut', mobile ? 300 : 280),
      colors: ['#0047ff', '#c9a84c'],
      labels: ['Medicina', 'Cirugía'],
      series: [d.supervision.medicina, d.supervision.cirugia],
      legend: { position: 'bottom', horizontalAlign: 'center' },
      dataLabels: { enabled: true, style: { fontSize: mobile ? '10px' : '12px' } },
      plotOptions: {
        pie: {
          donut: {
            size: mobile ? '58%' : '62%',
            labels: { show: true, total: { show: true, label: 'Registros', fontSize: mobile ? '11px' : '13px' } },
          },
        },
      },
      responsive: this.responsiveChart(280, 300),
    });

    this.chartPacientesTurno.set({
      chart: this.chartBase('bar', mobile ? 300 : 280),
      colors: ['#16a34a', '#ea580c', '#7c3aed'],
      series: [{ name: 'Pacientes', data: [d.pacientes.turnoM, d.pacientes.turnoT, d.pacientes.turnoN] }],
      xaxis: {
        categories: ['Mañana (M)', 'Tarde (T)', 'Noche (N)'],
        labels: { style: { fontSize: mobile ? '10px' : '12px' } },
      },
      plotOptions: { bar: { borderRadius: 8, columnWidth: mobile ? '62%' : '48%' } },
      dataLabels: { enabled: true, style: { fontSize: mobile ? '10px' : '12px' } },
      grid: { borderColor: '#e5e7eb', padding: { left: 4, right: 12 } },
      responsive: this.responsiveChart(280, 300),
    });

    this.chartEventos.set({
      chart: this.chartBase('bar', mobile ? 300 : 260),
      colors: ['#dc2626'],
      series: [{
        name: 'Casos',
        data: [
          d.supervision.evLpp,
          d.supervision.evCaidas,
          d.supervision.evFlebitis,
          d.supervision.evFugas,
          d.supervision.evRams,
        ],
      }],
      xaxis: {
        categories: ['LPP', 'Caídas', 'Flebitis', 'Fugas', 'RAMs'],
        labels: { style: { fontSize: '11px' } },
      },
      plotOptions: { bar: { borderRadius: 6, horizontal: true, barHeight: '55%' } },
      dataLabels: { enabled: true, style: { fontSize: '10px' } },
      grid: { borderColor: '#e5e7eb', padding: { left: 4, right: 16 } },
      yaxis: { labels: { maxWidth: mobile ? 120 : 160 } },
      responsive: this.responsiveChart(260, 300),
    });

    this.chartAsistencia.set({
      chart: this.chartBase('bar', mobile ? 380 : 320),
      colors: ['#0047ff'],
      series: [{
        name: 'Personal',
        data: [
          d.asistencia.programado,
          d.asistencia.faltas,
          d.asistencia.descMedico,
          d.asistencia.licSinGoce,
          d.asistencia.vacInprevistas,
          d.asistencia.licGravidez,
          d.asistencia.otros,
        ],
      }],
      xaxis: {
        categories: ['Programado', 'Faltas', 'Desc.Méd.', 'Lic.S/G', 'Vac.Imp.', 'Lic.Grav.', 'Otros'],
        labels: {
          rotate: mobile ? -65 : -30,
          rotateAlways: true,
          hideOverlappingLabels: false,
          style: { fontSize: mobile ? '9px' : '10px' },
        },
      },
      plotOptions: { bar: { borderRadius: 6, columnWidth: mobile ? '70%' : '55%' } },
      dataLabels: { enabled: false },
      grid: { borderColor: '#e5e7eb', padding: { bottom: mobile ? 20 : 8 } },
      responsive: this.responsiveChart(320, 380),
    });

    const top = d.pacientes.topUuhh;
    const topLabels = top.map((x) => (mobile && x.uuhh.length > 12 ? x.uuhh.slice(0, 12) + '…' : x.uuhh));
    this.chartTopUuhh.set({
      chart: this.chartBase('bar', mobile ? Math.max(320, top.length * 36) : 300),
      colors: ['#071233'],
      series: [{ name: 'Pacientes', data: top.map((x) => x.total) }],
      xaxis: {
        categories: topLabels,
        labels: {
          rotate: mobile ? -65 : -25,
          rotateAlways: top.length > 4,
          style: { fontSize: mobile ? '9px' : '10px' },
        },
      },
      plotOptions: { bar: { borderRadius: 6, columnWidth: mobile ? '68%' : '50%' } },
      dataLabels: { enabled: true, style: { fontSize: '10px' } },
      grid: { borderColor: '#e5e7eb', padding: { bottom: mobile ? 16 : 4 } },
      tooltip: { x: { formatter: (_v, opts) => top[opts?.dataPointIndex ?? 0]?.uuhh ?? '' } },
      responsive: this.responsiveChart(300, 340),
    });

    const a = d.areas;
    this.chartPersonalAreas.set({
      chart: this.chartBase('bar', mobile ? 300 : 280),
      colors: ['#0047ff', '#c9a84c'],
      series: [
        { name: 'Enfermeras (Jefe+Asist.)', data: [a.enfProgramadoMedicina, a.enfProgramadoCirugia] },
        { name: 'TCAS', data: [a.tcaProgramadoMedicina, a.tcaProgramadoCirugia] },
      ],
      xaxis: {
        categories: ['Medicina', 'Cirugía'],
        labels: { style: { fontSize: mobile ? '11px' : '12px' } },
      },
      plotOptions: { bar: { borderRadius: 8, columnWidth: mobile ? '70%' : '55%' } },
      dataLabels: { enabled: true, style: { fontSize: '11px' } },
      legend: { position: 'bottom', horizontalAlign: 'center' },
      grid: { borderColor: '#e5e7eb' },
      responsive: this.responsiveChart(280, 300),
    });

    this.chartPacientesAreas.set({
      chart: this.chartBase('donut', mobile ? 280 : 260),
      colors: ['#0047ff', '#c9a84c'],
      labels: ['Medicina', 'Cirugía'],
      series: [a.pacientesMedicina, a.pacientesCirugia],
      legend: { position: 'bottom' },
      dataLabels: { enabled: true },
      plotOptions: {
        pie: {
          donut: {
            size: '60%',
            labels: { show: true, total: { show: true, label: 'Pacientes' } },
          },
        },
      },
      responsive: this.responsiveChart(260, 280),
    });

    this.chartComplementarios.set({
      chart: this.chartBase('bar', mobile ? 300 : 280),
      colors: ['#0ea5e9', '#dc2626', '#7c3aed', '#ea580c'],
      series: [{
        name: 'Total período',
        data: [a.totalRenalTurnos, a.totalTriaje, a.totalUrpa, a.totalOpB4],
      }],
      xaxis: {
        categories: ['Renal (turnos)', 'Triaje', 'URPA', 'OPE. B4'],
        labels: { rotate: mobile ? -35 : 0, style: { fontSize: '11px' } },
      },
      plotOptions: { bar: { borderRadius: 8, columnWidth: '58%' } },
      dataLabels: { enabled: true, style: { fontSize: '11px' } },
      grid: { borderColor: '#e5e7eb' },
      responsive: this.responsiveChart(280, 300),
    });
  }

  private chartBase(type: ApexChart['type'], height: number): ApexChart {
    return {
      type,
      height,
      width: '100%',
      fontFamily: 'inherit',
      redrawOnWindowResize: true,
      redrawOnParentResize: true,
      toolbar: { show: false },
      animations: { enabled: true },
    };
  }

  private responsiveChart(heightMd: number, heightSm: number): ApexResponsive[] {
    return [
      {
        breakpoint: 1024,
        options: { chart: { height: heightMd } },
      },
      {
        breakpoint: 768,
        options: {
          chart: { height: heightSm },
          legend: { position: 'bottom', horizontalAlign: 'center' },
        },
      },
      {
        breakpoint: 480,
        options: {
          chart: { height: heightSm + 24 },
        },
      },
    ];
  }

  private fmtCorta(fecha: string): string {
    const [, m, d] = fecha.split('-');
    return `${d}/${m}`;
  }

  private hoy(): string {
    return this.toIso(new Date());
  }

  private haceDias(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return this.toIso(d);
  }

  private toIso(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
