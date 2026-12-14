import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { extractApiError } from '../../core/http/api-error.util';
import {
  MISSION_PRIORITIES,
  MISSION_PRIORITY_LABELS,
  MissionDetail,
  MissionPriority,
  MissionRequest,
  MissionStatus,
  MissionSummary,
  MissionUpdateRequest
} from '../../core/models/mission.model';
import { PersonnelSummary } from '../../core/models/personnel.model';
import { Unit } from '../../core/models/unit.model';
import { MissionService } from '../../core/services/mission.service';
import { NotificationService } from '../../core/services/notification.service';
import { PersonnelService } from '../../core/services/personnel.service';
import { UnitService } from '../../core/services/unit.service';
import { WorkflowService } from '../../shared/workflow/workflow.service';
import {
  missionAssignTrace,
  missionCancelTrace,
  missionCompleteTrace,
  missionCreateTrace,
  missionDeleteTrace,
  missionReadTrace,
  missionStartTrace,
  missionUnassignTrace,
  missionUpdateTrace
} from '../../shared/workflow/steps/mission.steps';

@Component({
  selector: 'app-missions',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './missions.component.html',
  styleUrl: './missions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MissionsComponent implements OnInit {
  private readonly api = inject(MissionService);
  private readonly unitApi = inject(UnitService);
  private readonly personnelApi = inject(PersonnelService);
  private readonly notifications = inject(NotificationService);
  private readonly workflow = inject(WorkflowService);
  private readonly fb = inject(FormBuilder);

  readonly priorities = MISSION_PRIORITIES;
  readonly priorityLabels = MISSION_PRIORITY_LABELS;

  readonly missions = signal<MissionSummary[]>([]);
  readonly units = signal<Unit[]>([]);
  readonly availablePersonnel = signal<PersonnelSummary[]>([]);
  readonly loading = signal(true);
  readonly unitFilter = new FormControl<number | null>(null);

  readonly formOpen = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});

  readonly selected = signal<MissionDetail | null>(null);
  readonly detailLoading = signal(false);
  readonly busy = signal(false);

  readonly assignOpen = signal(false);
  readonly assignTarget = signal<MissionDetail | null>(null);
  readonly selectedPersonnelIds = signal<number[]>([]);
  readonly assigning = signal(false);
  readonly personnelSearch = signal('');

  readonly cancelOpen = signal(false);
  readonly cancelTarget = signal<MissionDetail | null>(null);
  readonly cancelReason = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  readonly deleteTarget = signal<MissionSummary | null>(null);
  readonly deleting = signal(false);

  readonly totals = computed(() => {
    const list = this.missions();
    return {
      total: list.length,
      running: list.filter(mission => mission.status === 'EN_COURS').length,
      planned: list.filter(mission => mission.status === 'PLANIFIEE').length,
      assigned: list.reduce((sum, mission) => sum + mission.assignedCount, 0)
    };
  });

  readonly filteredPersonnel = computed(() => {
    const term = this.personnelSearch().trim().toLowerCase();
    const assignedIds = new Set((this.assignTarget()?.assignedPersonnel ?? []).map(person => person.id));
    return this.availablePersonnel().filter(person => {
      if (assignedIds.has(person.id)) {
        return false;
      }
      if (!term) {
        return true;
      }
      return person.fullName.toLowerCase().includes(term)
        || person.matricule.toLowerCase().includes(term)
        || person.unitCode.toLowerCase().includes(term);
    });
  });

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(30)]],
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: [''],
    priority: ['NORMALE' as MissionPriority, Validators.required],
    startDate: [''],
    endDate: [''],
    unitId: this.fb.control<number | null>(null, Validators.required)
  });

  ngOnInit(): void {
    this.load();
    this.unitFilter.valueChanges.subscribe(() => this.load());
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      missions: this.api.list(this.unitFilter.value),
      units: this.unitApi.list(),
      personnel: this.personnelApi.list(0, 50, 'lastName,asc')
    }).subscribe({
      next: ({ missions, units, personnel }) => {
        this.missions.set(missions);
        this.units.set(units);
        this.availablePersonnel.set(personnel.content);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.fieldErrors.set({});
    this.form.reset({
      code: '',
      title: '',
      description: '',
      priority: 'NORMALE',
      startDate: '',
      endDate: '',
      unitId: this.unitFilter.value ?? this.units()[0]?.id ?? null
    });
    this.form.controls.code.enable();
    this.formOpen.set(true);
  }

  openEdit(mission: MissionSummary | MissionDetail): void {
    this.api.get(mission.id).subscribe(detail => {
      this.closeDetail();
      this.editingId.set(detail.id);
      this.fieldErrors.set({});
      this.form.reset({
        code: detail.code,
        title: detail.title,
        description: detail.description ?? '',
        priority: detail.priority,
        startDate: detail.startDate ?? '',
        endDate: detail.endDate ?? '',
        unitId: detail.unitId
      });
      this.form.controls.code.disable();
      this.formOpen.set(true);
    });
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.form.controls.code.enable();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.unitId == null) {
      return;
    }

    this.saving.set(true);
    this.fieldErrors.set({});
    const id = this.editingId();

    if (id == null) {
      const request: MissionRequest = {
        code: raw.code ?? '',
        title: raw.title ?? '',
        description: raw.description ?? '',
        priority: raw.priority ?? 'NORMALE',
        startDate: raw.startDate ? raw.startDate : null,
        endDate: raw.endDate ? raw.endDate : null,
        unitId: raw.unitId
      };
      this.api.create(request).subscribe({
        next: mission => {
          this.saving.set(false);
          this.formOpen.set(false);
          this.notifications.success(`Mission créée : ${mission.code} — ${mission.title}`);
          this.load();
          this.workflow.show(missionCreateTrace(mission));
        },
        error: error => this.afterSaveError(error)
      });
      return;
    }

    const request: MissionUpdateRequest = {
      title: raw.title ?? '',
      description: raw.description ?? '',
      priority: raw.priority ?? 'NORMALE',
      startDate: raw.startDate ? raw.startDate : null,
      endDate: raw.endDate ? raw.endDate : null,
      unitId: raw.unitId
    };
    this.api.update(id, request).subscribe({
      next: mission => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.form.controls.code.enable();
        this.notifications.success(`Mission mise à jour : ${mission.code} — ${mission.title}`);
        this.load();
        this.workflow.show(missionUpdateTrace(mission));
      },
      error: error => this.afterSaveError(error)
    });
  }

  private afterSaveError(error: unknown): void {
    this.saving.set(false);
    const apiError = extractApiError(error);
    if (apiError?.fieldErrors) {
      this.fieldErrors.set(apiError.fieldErrors);
    }
  }

  view(mission: MissionSummary): void {
    this.detailLoading.set(true);
    this.api.get(mission.id).subscribe({
      next: detail => {
        this.selected.set(detail);
        this.detailLoading.set(false);
        this.workflow.show(missionReadTrace(detail));
      },
      error: () => this.detailLoading.set(false)
    });
  }

  closeDetail(): void {
    this.selected.set(null);
  }

  refreshDetail(detail: MissionDetail): void {
    this.selected.set(detail);
    this.load();
  }

  startMission(mission: MissionDetail): void {
    this.busy.set(true);
    this.api.start(mission.id).subscribe({
      next: detail => {
        this.busy.set(false);
        this.notifications.success(`Mission démarrée : ${detail.code}`);
        this.refreshDetail(detail);
        this.workflow.show(missionStartTrace(detail));
      },
      error: () => this.busy.set(false)
    });
  }

  completeMission(mission: MissionDetail): void {
    this.busy.set(true);
    this.api.complete(mission.id).subscribe({
      next: detail => {
        this.busy.set(false);
        this.notifications.success(`Mission terminée : ${detail.code}`);
        this.refreshDetail(detail);
        this.workflow.show(missionCompleteTrace(detail));
      },
      error: () => this.busy.set(false)
    });
  }

  openCancel(mission: MissionDetail): void {
    this.cancelReason.reset('');
    this.cancelTarget.set(mission);
    this.cancelOpen.set(true);
  }

  closeCancel(): void {
    this.cancelOpen.set(false);
    this.cancelTarget.set(null);
  }

  confirmCancel(): void {
    const target = this.cancelTarget();
    if (!target) {
      return;
    }
    if (this.cancelReason.invalid) {
      this.cancelReason.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.api.cancel(target.id, this.cancelReason.value).subscribe({
      next: detail => {
        this.busy.set(false);
        this.cancelOpen.set(false);
        this.cancelTarget.set(null);
        this.notifications.success(`Mission annulée : ${detail.code}`);
        this.refreshDetail(detail);
        this.workflow.show(missionCancelTrace(detail));
      },
      error: () => this.busy.set(false)
    });
  }

  openAssign(mission: MissionDetail): void {
    this.personnelSearch.set('');
    this.selectedPersonnelIds.set([]);
    this.assignTarget.set(mission);
    this.assignOpen.set(true);
    // On recharge la liste pour ne pas proposer des personnes déjà affectées
    // depuis l'ouverture de l'écran.
    this.personnelApi.list(0, 50, 'lastName,asc').subscribe(page => {
      this.availablePersonnel.set(page.content);
    });
  }

  closeAssign(): void {
    this.assignOpen.set(false);
    this.assignTarget.set(null);
  }

  togglePersonnel(id: number): void {
    this.selectedPersonnelIds.update(ids =>
      ids.includes(id) ? ids.filter(current => current !== id) : [...ids, id]
    );
  }

  isPersonnelSelected(id: number): boolean {
    return this.selectedPersonnelIds().includes(id);
  }

  confirmAssign(): void {
    const target = this.assignTarget();
    const ids = this.selectedPersonnelIds();
    if (!target || ids.length === 0) {
      return;
    }
    this.assigning.set(true);
    this.api.assign(target.id, ids).subscribe({
      next: detail => {
        this.assigning.set(false);
        this.assignOpen.set(false);
        this.assignTarget.set(null);
        this.notifications.success(`${ids.length} militaire(s) affecté(s) à ${detail.code}`);
        this.refreshDetail(detail);
        this.workflow.show(missionAssignTrace(detail));
      },
      error: () => this.assigning.set(false)
    });
  }

  unassign(mission: MissionDetail, person: PersonnelSummary): void {
    this.busy.set(true);
    this.api.unassign(mission.id, person.id).subscribe({
      next: detail => {
        this.busy.set(false);
        this.notifications.info(`${person.fullName} retiré de ${detail.code}`);
        this.refreshDetail(detail);
        this.workflow.show(missionUnassignTrace(detail, person));
      },
      error: () => this.busy.set(false)
    });
  }

  askDelete(mission: MissionSummary): void {
    this.deleteTarget.set(mission);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) {
      return;
    }
    this.deleting.set(true);
    this.api.delete(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.notifications.success(`Mission supprimée : ${target.code}`);
        this.load();
        this.workflow.show(missionDeleteTrace(target));
      },
      error: () => this.deleting.set(false)
    });
  }

  onPersonnelSearch(event: Event): void {
    this.personnelSearch.set((event.target as HTMLInputElement).value);
  }

  statusClass(status: MissionStatus): string {
    switch (status) {
      case 'EN_COURS': return 'badge badge--green';
      case 'PLANIFIEE': return 'badge badge--blue';
      case 'TERMINEE': return 'badge badge--neutral';
      case 'ANNULEE': return 'badge badge--red';
      default: return 'badge badge--neutral';
    }
  }

  priorityClass(priority: MissionPriority): string {
    switch (priority) {
      case 'CRITIQUE': return 'badge badge--red';
      case 'HAUTE': return 'badge badge--amber';
      case 'NORMALE': return 'badge badge--blue';
      default: return 'badge badge--neutral';
    }
  }

  fieldError(name: string): string | null {
    return this.fieldErrors()[name] ?? null;
  }

  formatDate(value: string | null): string {
    if (!value) {
      return '—';
    }
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }
}
