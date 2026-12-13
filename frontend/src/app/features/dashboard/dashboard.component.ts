import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { BaseService } from '../../core/services/base.service';
import { MissionService } from '../../core/services/mission.service';
import { PersonnelService } from '../../core/services/personnel.service';
import { UnitService } from '../../core/services/unit.service';
import { Base } from '../../core/models/base.model';
import { MissionStatus, MissionSummary } from '../../core/models/mission.model';
import { PersonnelSummary } from '../../core/models/personnel.model';
import { Unit } from '../../core/models/unit.model';

interface DashboardStats {
  personnel: number;
  active: number;
  soldiers: number;
  officers: number;
  units: number;
  bases: number;
  missions: number;
  activeMissions: number;
  plannedMissions: number;
  completedMissions: number;
  payroll: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  private readonly personnelApi = inject(PersonnelService);
  private readonly unitApi = inject(UnitService);
  private readonly missionApi = inject(MissionService);
  private readonly baseApi = inject(BaseService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly personnel = signal<PersonnelSummary[]>([]);
  readonly units = signal<Unit[]>([]);
  readonly bases = signal<Base[]>([]);
  readonly missions = signal<MissionSummary[]>([]);

  readonly stats = computed<DashboardStats>(() => {
    const people = this.personnel();
    const missionList = this.missions();
    return {
      personnel: people.length,
      active: people.filter(person => person.active).length,
      soldiers: people.filter(person => person.category === 'SOLDAT').length,
      officers: people.filter(person => person.category === 'OFFICIER').length,
      units: this.units().length,
      bases: this.bases().length,
      missions: missionList.length,
      activeMissions: missionList.filter(mission => mission.status === 'EN_COURS').length,
      plannedMissions: missionList.filter(mission => mission.status === 'PLANIFIEE').length,
      completedMissions: missionList.filter(mission => mission.status === 'TERMINEE').length,
      payroll: people.reduce((sum, person) => sum + person.monthlyAllowance, 0)
    };
  });

  readonly recentMissions = computed(() =>
    [...this.missions()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 5)
  );

  readonly readiness = computed(() => {
    const total = this.stats().personnel;
    return total === 0 ? 0 : Math.round((this.stats().active / total) * 100);
  });

  readonly soldierShare = computed(() => {
    const total = this.stats().personnel;
    return total === 0 ? 0 : Math.round((this.stats().soldiers / total) * 100);
  });

  readonly officerShare = computed(() => {
    const total = this.stats().personnel;
    return total === 0 ? 0 : Math.round((this.stats().officers / total) * 100);
  });

  statusClass(status: MissionStatus): string {
    switch (status) {
      case 'EN_COURS': return 'badge badge--green';
      case 'PLANIFIEE': return 'badge badge--blue';
      case 'TERMINEE': return 'badge badge--neutral';
      case 'ANNULEE': return 'badge badge--red';
    }
    return 'badge badge--neutral';
  }

  priorityClass(priority: string): string {
    switch (priority) {
      case 'CRITIQUE': return 'badge badge--red';
      case 'HAUTE': return 'badge badge--amber';
      case 'NORMALE': return 'badge badge--blue';
      default: return 'badge badge--neutral';
    }
  }

  ngOnInit(): void {
    forkJoin({
      personnel: this.personnelApi.list(0, 50, 'lastName,asc'),
      units: this.unitApi.list(),
      missions: this.missionApi.list(),
      bases: this.baseApi.list()
    }).subscribe({
      next: ({ personnel, units, missions, bases }) => {
        this.personnel.set(personnel.content);
        this.units.set(units);
        this.missions.set(missions);
        this.bases.set(bases);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger le tableau de bord.');
        this.loading.set(false);
      }
    });
  }
}
