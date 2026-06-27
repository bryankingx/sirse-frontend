import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  signal,
} from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from '../../material/material.module';
import { Acronimo } from '../../model/acronimo';
import {
  AreaExtraSupervision,
  CoberturaAusentismoItem,
  LISTA_MEDICINA_MODULOS,
  ListaMedicinaModulo,
  MOTIVOS_AUSENTISMO,
  MotivoAusentismoItem,
  RrhhDemandaItem,
} from '../../model/lista-medicina-extra';
import { TURNOS_UNIDAD, TurnoSupervision, esTurno7am, filtrarTurnosSupervision, turnoPlantilla7am } from '../../model/registro-supervision';
import { AcronimoService } from '../../services/acronimo.service';
import { ListaMedicinaExtraService } from '../../services/lista-medicina-extra.service';
import { forkJoin } from 'rxjs';

type ItemRow = MotivoAusentismoItem | RrhhDemandaItem | CoberturaAusentismoItem;

@Component({
  selector: 'app-lista-medicina-extra-form',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './lista-medicina-extra-form.component.html',
  styleUrls: ['./lista-medicina-extra-form.component.css', './pacientes-form.component.css', './medicina-form.component.css'],
})
export class ListaMedicinaExtraFormComponent implements OnInit {
  @Input({ required: true }) modulo!: ListaMedicinaModulo;
  @Input() area: AreaExtraSupervision = 'MEDICINA';
  @Input({ required: true }) fechaReporte!: string;
  @Output() volver = new EventEmitter<void>();
  @Output() registrosActualizados = new EventEmitter<void>();
  @Output() fechaReporteChange = new EventEmitter<string>();

  turnos = TURNOS_UNIDAD;
  motivos = MOTIVOS_AUSENTISMO;
  turnoSeleccionado = signal<TurnoSupervision>('M');
  turnosConDatos = signal<Set<TurnoSupervision>>(new Set());
  acronimosCatalogo = signal<Acronimo[]>([]);
  acronimosFiltrados = signal<Acronimo[]>([]);
  ingresoForm!: FormGroup;
  lista = signal<ItemRow[]>([]);
  cargando = signal(false);
  guardando = signal(false);

  constructor(
    private fb: FormBuilder,
    private service: ListaMedicinaExtraService,
    private acronimoService: AcronimoService,
    private snack: MatSnackBar
  ) {}

  meta = () => LISTA_MEDICINA_MODULOS[this.modulo];

  ngOnInit(): void {
    this.buildForm();
    this.cargarAcronimos();
    this.cargarEstadoTurnos();
    this.cargarLista();
    const uuhhCtrl = this.ingresoForm.get('uuhh');
    if (uuhhCtrl) {
      uuhhCtrl.valueChanges.subscribe((v) => this.filtrarAcronimos(String(v ?? '')));
    }
  }

  private buildForm(): void {
    const hoy = this.fechaDelDia();
    if (this.modulo === 'motivo') {
      this.ingresoForm = this.fb.group({
        uh: [''],
        go: [''],
        apellidosNombres: [''],
        motivo: [''],
        turnoD: [false],
        turnoM: [false],
        turnoT: [false],
        turnoN: [false],
        fechaAusencia: [hoy],
      });
    } else if (this.modulo === 'demanda') {
      this.ingresoForm = this.fb.group({
        deFecha: [hoy],
        uh: [''],
        go: [''],
        apellidosNombres: [''],
        ct: [false],
        ta: [false],
        rs: [false],
        turnoM: [false],
        turnoT: [false],
        turnoN: [false],
      });
    } else {
      this.ingresoForm = this.fb.group({
        uuhh: [''],
        go: [''],
        apellidosNombres: [''],
        aUh: [''],
        cubreM: [false],
        cubreT: [false],
        cubreN: [false],
      });
    }
  }

  tituloArea(): string {
    return this.area === 'CIRUGIA' ? 'Cirugía' : 'Medicina';
  }

  private cargarAcronimos(): void {
    if (this.modulo !== 'cobertura') return;
    if (this.area === 'CIRUGIA') {
      this.acronimoService.listar('CIRUGIA').subscribe({
        next: (cirugia) => {
          const todos = [...cirugia].sort((a, b) =>
            (a.uuhh ?? '').localeCompare(b.uuhh ?? '', 'es')
          );
          this.acronimosCatalogo.set(todos);
          this.acronimosFiltrados.set(todos.slice(0, 15));
        },
      });
      return;
    }
    forkJoin({
      medicina: this.acronimoService.listar('MEDICINA'),
      cirugia: this.acronimoService.listar('CIRUGIA'),
    }).subscribe({
      next: ({ medicina, cirugia }) => {
        const todos = [...medicina, ...cirugia].sort((a, b) =>
          (a.uuhh ?? '').localeCompare(b.uuhh ?? '', 'es')
        );
        this.acronimosCatalogo.set(todos);
        this.acronimosFiltrados.set(todos.slice(0, 15));
      },
    });
  }

  filtrarAcronimos(query: string): void {
    const q = query.trim().toLowerCase();
    const todos = this.acronimosCatalogo();
    if (!q) {
      this.acronimosFiltrados.set(todos.slice(0, 15));
      return;
    }
    this.acronimosFiltrados.set(
      todos
        .filter(
          (a) =>
            (a.uuhh ?? '').toLowerCase().includes(q) ||
            (a.uuhhdesc ?? '').toLowerCase().includes(q)
        )
        .slice(0, 20)
    );
  }

  onUuhhFocus(): void {
    this.filtrarAcronimos(String(this.ingresoForm.get('uuhh')?.value ?? ''));
  }

  seleccionarTurno(turno: TurnoSupervision): void {
    this.turnoSeleccionado.set(turno);
    this.limpiarIngreso();
    this.cargarLista();
  }

  cargarEstadoTurnos(fecha = this.fechaReporte): void {
    this.service.turnosConDatos(this.modulo, fecha, this.area).subscribe({
      next: (lista) => {
        const turnos = filtrarTurnosSupervision(lista);
        this.turnosConDatos.set(new Set(turnos));
      },
    });
  }

  turnoTieneDatos(turno: TurnoSupervision): boolean {
    return this.turnosConDatos().has(turno);
  }

  tieneDatos(): boolean {
    return this.turnoTieneDatos(this.turnoSeleccionado());
  }

  cambiarFecha(ev: Event): void {
    const nueva = (ev.target as HTMLInputElement).value;
    this.fechaReporteChange.emit(nueva);
    this.turnoSeleccionado.set('M');
    this.cargarEstadoTurnos(nueva);
    this.cargarLista(nueva);
  }

  cargarLista(fecha = this.fechaReporte): void {
    this.cargando.set(true);
    const turno = this.turnoSeleccionado();
    this.service.listar(this.modulo, fecha, turno, this.area).subscribe({
      next: (data) => {
        const items = data as ItemRow[];
        if (items.length > 0 || !esTurno7am(turno)) {
          this.lista.set(items);
          this.cargando.set(false);
          return;
        }
        this.service.listar(this.modulo, fecha, turnoPlantilla7am(), this.area).subscribe({
          next: (plantilla) => {
            this.lista.set(plantilla as ItemRow[]);
            this.cargando.set(false);
          },
          error: () => {
            this.lista.set([]);
            this.cargando.set(false);
          },
        });
      },
      error: () => {
        this.lista.set([]);
        this.cargando.set(false);
      },
    });
  }

  private validarIngreso(): ItemRow | null {
    const nombres = String(this.ingresoForm.get('apellidosNombres')?.value ?? '').trim();
    if (!nombres) {
      this.snack.open('Ingrese apellidos y nombres', 'OK', { duration: 3000, panelClass: 'snack-warn' });
      return null;
    }
    const raw = this.ingresoForm.getRawValue();
    if (this.modulo === 'motivo') {
      return {
        uh: raw.uh ? String(raw.uh).trim() : null,
        go: raw.go ? String(raw.go).trim() : null,
        apellidosNombres: nombres,
        motivo: raw.motivo || null,
        turnoD: !!raw.turnoD,
        turnoM: !!raw.turnoM,
        turnoT: !!raw.turnoT,
        turnoN: !!raw.turnoN,
        fechaAusencia: raw.fechaAusencia || null,
      };
    }
    if (this.modulo === 'demanda') {
      return {
        deFecha: raw.deFecha || null,
        uh: raw.uh ? String(raw.uh).trim() : null,
        go: raw.go ? String(raw.go).trim() : null,
        apellidosNombres: nombres,
        ct: !!raw.ct,
        ta: !!raw.ta,
        rs: !!raw.rs,
        turnoM: !!raw.turnoM,
        turnoT: !!raw.turnoT,
        turnoN: !!raw.turnoN,
      };
    }
    const uuhh = String(raw.uuhh ?? '').trim();
    if (uuhh && !this.uuhhEsValido(uuhh)) {
      this.snack.open('Seleccione UUHH válida de la lista', 'OK', { duration: 3500, panelClass: 'snack-warn' });
      return null;
    }
    return {
      uuhh: uuhh ? uuhh.toUpperCase() : null,
      go: raw.go ? String(raw.go).trim() : null,
      apellidosNombres: nombres,
      aUh: raw.aUh ? String(raw.aUh).trim() : null,
      cubreM: !!raw.cubreM,
      cubreT: !!raw.cubreT,
      cubreN: !!raw.cubreN,
    };
  }

  private uuhhEsValido(codigo: string): boolean {
    const c = codigo.trim().toUpperCase();
    return this.acronimosCatalogo().some((a) => (a.uuhh ?? '').toUpperCase() === c);
  }

  registrar(): void {
    const item = this.validarIngreso();
    if (!item) return;
    const nuevaLista = [...this.lista(), item];
    this.lista.set(nuevaLista);
    this.limpiarIngreso();
    this.persistir(nuevaLista, 'Registro agregado al turno');
  }

  eliminarFila(i: number): void {
    const nuevaLista = this.lista().filter((_, idx) => idx !== i);
    this.lista.set(nuevaLista);
    this.persistir(nuevaLista, 'Registro eliminado del turno');
  }

  private persistir(items: ItemRow[], mensajeOk?: string): void {
    const registros = items.filter((v) => v.apellidosNombres?.trim());
    this.guardando.set(true);
    this.service
      .sincronizar(this.modulo, {
        fecha: this.fechaReporte,
        turno: this.turnoSeleccionado(),
        area: this.area,
        registros,
      })
      .subscribe({
        next: (data) => {
          this.lista.set(data as ItemRow[]);
          this.guardando.set(false);
          this.registrosActualizados.emit();
          this.cargarEstadoTurnos();
          this.snack.open(mensajeOk ?? 'Lista guardada', 'OK', { duration: 2500, panelClass: 'snack-ok' });
        },
        error: () => {
          this.guardando.set(false);
          this.cargarLista();
          this.snack.open('No se pudo guardar', 'OK', { duration: 4000 });
        },
      });
  }

  private limpiarIngreso(): void {
    const hoy = this.fechaDelDia();
    if (this.modulo === 'motivo') {
      this.ingresoForm.reset({
        uh: '', go: '', apellidosNombres: '', motivo: '',
        turnoD: false, turnoM: false, turnoT: false, turnoN: false, fechaAusencia: hoy,
      });
    } else if (this.modulo === 'demanda') {
      this.ingresoForm.reset({
        deFecha: hoy, uh: '', go: '', apellidosNombres: '',
        ct: false, ta: false, rs: false, turnoM: false, turnoT: false, turnoN: false,
      });
    } else {
      this.ingresoForm.reset({ uuhh: '', go: '', apellidosNombres: '', aUh: '', cubreM: false, cubreT: false, cubreN: false });
    }
  }

  turnoLabel(): string {
    return this.turnos.find((t) => t.value === this.turnoSeleccionado())?.desc ?? '';
  }

  motivoLabel(v?: string | null): string {
    return this.motivos.find((m) => m.value === v)?.label ?? (v || '—');
  }

  siNo(v?: boolean | null): string {
    return v ? 'Sí' : '—';
  }

  marcadoX(v?: boolean | null): string {
    return v ? 'X' : '—';
  }

  asMotivo(p: ItemRow): MotivoAusentismoItem {
    return p as MotivoAusentismoItem;
  }

  asDemanda(p: ItemRow): RrhhDemandaItem {
    return p as RrhhDemandaItem;
  }

  asCobertura(p: ItemRow): CoberturaAusentismoItem {
    return p as CoberturaAusentismoItem;
  }

  private fechaDelDia(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
