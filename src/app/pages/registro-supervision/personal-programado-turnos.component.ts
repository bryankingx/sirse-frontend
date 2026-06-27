import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../material/material.module';
import { TURNOS } from '../../model/registro-supervision';
import { TURNOS_PERSONAL, enfTotalTurno, personalField } from '../../model/personal-programado-turnos';

@Component({
  selector: 'app-personal-programado-turnos',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './personal-programado-turnos.component.html',
  styleUrls: ['./personal-programado-turnos.component.css'],
})
export class PersonalProgramadoTurnosComponent {
  @Input({ required: true }) form!: FormGroup;
  @Input({ required: true }) prefix!: string;

  turnos = TURNOS.filter((t) => TURNOS_PERSONAL.includes(t.value as 'M' | 'T' | 'N'));

  field(turno: 'M' | 'T' | 'N', role: 'EnfJefe' | 'EnfAsist' | 'Tcas'): string {
    return personalField(this.prefix, turno, role);
  }

  totalEnf(turno: 'M' | 'T' | 'N'): number {
    return enfTotalTurno(this.form, this.prefix, turno);
  }
}
