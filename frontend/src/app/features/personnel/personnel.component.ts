import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { extractApiError } from '../../core/http/api-error.util';
import { PageResponse } from '../../core/models/common.model';
import {
  PersonnelCreateRequest,
  PersonnelDetail,
  PersonnelSummary,
  PersonnelType,
  PersonnelUpdateRequest,
  RANK_LABELS,
  RANKS,
  Rank,
  SPECIALTIES,
  SPECIALTY_LABELS,
  Specialty
} from '../../core/models/personnel.model';
import { Unit } from '../../core/models/unit.model';
import { NotificationService } from '../../core/services/notification.service';
import { PersonnelService } from '../../core/services/personnel.service';
import { UnitService } from '../../core/services/unit.service';
import { WorkflowService } from '../../shared/workflow/workflow.service';
import {
  personnelActiveTrace,
  personnelCreateTrace,
  personnelDeleteTrace,
  personnelPromoteTrace,
  personnelReadTrace,
  personnelUpdateTrace
} from '../../shared/workflow/steps/personnel.steps';

type FormMode = 'create' | 'edit';

@Component({
  selector: 'app-personnel',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './personnel.component.html',
  styleUrl: './personnel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PersonnelComponent implements OnInit {
  private readonly api = inject(PersonnelService);
  private readonly unitApi = inject(UnitService);
  private readonly notifications = inject(NotificationService);
  private readonly workflow = inject(WorkflowService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly ranks = RANKS;
  readonly rankLabels = RANK_LABELS;
  readonly specialties = SPECIALTIES;
  readonly specialtyLabels = SPECIALTY_LABELS;

  readonly page = signal(0);
  readonly size = signal(10);
  readonly sort = signal('lastName,asc');
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly unitFilter = new FormControl<number | null>(null);

  readonly pageData = signal<PageResponse<PersonnelSummary> | null>(null);
  readonly units = signal<Unit[]>([]);
  readonly loading = signal(true);

  readonly selected = signal<PersonnelDetail | null>(null);
  readonly detailLoading = signal(false);

  readonly formOpen = signal(false);
  readonly formMode = signal<FormMode>('create');
  readonly selectedType = signal<PersonnelType>('SOLDAT');
  readonly saving = signal(false);
  readonly fieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<PersonnelSummary | null>(null);
  readonly deleting = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly promoteTarget = signal<PersonnelDetail | null>(null);
  readonly promotePolicy = signal('standardPromotionPolicy');
  readonly promoting = signal(false);

  readonly form = this.fb.group({
    matricule: ['', [Validators.required, Validators.pattern(/^MIL-\d{4}$/)]],
    firstName: ['', [Validators.required, Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.maxLength(60)]],
    rank: ['SOLDAT' as Rank, Validators.required],
    type: ['SOLDAT' as PersonnelType, Validators.required],
    specialty: this.fb.control<Specialty | null>(null),
    commandLevel: this.fb.control<number | null>(null),
    unitId: this.fb.control<number | null>(null, Validators.required),
    baseSalary: this.fb.control<number | null>(1800, [Validators.required, Validators.min(0)]),
    skillsText: ['']
  });

  readonly totalPages = computed(() => this.pageData()?.totalPages ?? 0);
  readonly totalElements = computed(() => this.pageData()?.totalElements ?? 0);
  readonly isFirst = computed(() => this.pageData()?.first ?? true);
  readonly isLast = computed(() => this.pageData()?.last ?? true);

  constructor() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.page.set(0);
      this.load();
    });

    this.unitFilter.valueChanges.pipe(
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.page.set(0);
      this.load();
    });
  }

  ngOnInit(): void {
    const unitId = Number(this.route.snapshot.queryParamMap.get('unitId'));
    if (!Number.isNaN(unitId) && unitId > 0) {
      this.unitFilter.setValue(unitId, { emitEvent: false });
    }

    this.unitApi.list().subscribe(units => this.units.set(units));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.list(
      this.page(),
      this.size(),
      this.sort(),
      this.unitFilter.value,
      this.searchControl.value
    ).subscribe({
      next: page => {
        this.pageData.set(page);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages()) {
      return;
    }
    this.page.set(page);
    this.load();
  }

  onSortChange(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value);
    this.page.set(0);
    this.load();
  }

  resetFilters(): void {
    this.searchControl.setValue('');
    this.unitFilter.setValue(null);
    this.sort.set('lastName,asc');
    this.page.set(0);
    this.load();
  }

  view(person: PersonnelSummary): void {
    this.detailLoading.set(true);
    this.api.get(person.id).subscribe({
      next: detail => {
        this.selected.set(detail);
        this.detailLoading.set(false);
        this.workflow.show(personnelReadTrace(detail));
      },
      error: () => this.detailLoading.set(false)
    });
  }

  closeDetail(): void {
    this.selected.set(null);
  }

  editFromDetail(detail: PersonnelDetail): void {
    this.selected.set(null);
    this.formMode.set('edit');
    this.editingId.set(detail.id);
    this.selectedType.set(detail.category);
    this.fieldErrors.set({});
    this.form.reset({
      matricule: detail.matricule,
      firstName: detail.firstName,
      lastName: detail.lastName,
      rank: detail.rank,
      type: detail.category,
      specialty: detail.specialty,
      commandLevel: detail.commandLevel,
      unitId: detail.unitId,
      baseSalary: detail.baseSalary,
      skillsText: detail.skills.join(', ')
    });
    this.form.controls.matricule.disable();
    this.form.controls.type.disable();
    this.formOpen.set(true);
  }

  openPromoteDetail(detail: PersonnelDetail): void {
    this.promotePolicy.set('standardPromotionPolicy');
    this.promoteTarget.set(detail);
  }

  openCreate(): void {
    this.formMode.set('create');
    this.editingId.set(null);
    this.selectedType.set('SOLDAT');
    this.fieldErrors.set({});
    this.form.reset({
      matricule: '',
      firstName: '',
      lastName: '',
      rank: 'SOLDAT',
      type: 'SOLDAT',
      specialty: null,
      commandLevel: null,
      unitId: this.units()[0]?.id ?? null,
      baseSalary: 1800,
      skillsText: ''
    });
    this.form.controls.matricule.enable();
    this.form.controls.type.enable();
    this.formOpen.set(true);
  }

  openEdit(person: PersonnelSummary): void {
    this.formMode.set('edit');
    this.detailLoading.set(true);
    this.api.get(person.id).subscribe({
      next: detail => {
        this.selected.set(null);
        this.editingId.set(detail.id);
        this.selectedType.set(detail.category);
        this.fieldErrors.set({});
        this.form.reset({
          matricule: detail.matricule,
          firstName: detail.firstName,
          lastName: detail.lastName,
          rank: detail.rank,
          type: detail.category,
          specialty: detail.specialty,
          commandLevel: detail.commandLevel,
          unitId: detail.unitId,
          baseSalary: detail.baseSalary,
          skillsText: detail.skills.join(', ')
        });
        this.form.controls.matricule.disable();
        this.form.controls.type.disable();
        this.formOpen.set(true);
        this.detailLoading.set(false);
      },
      error: () => this.detailLoading.set(false)
    });
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.fieldErrors.set({});
  }

  onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as PersonnelType;
    this.selectedType.set(value);
    if (value === 'SOLDAT') {
      this.form.controls.commandLevel.setValue(null);
    } else {
      this.form.controls.specialty.setValue(null);
    }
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

    const skills = (raw.skillsText ?? '')
      .split(',')
      .map(skill => skill.trim())
      .filter(skill => skill.length > 0);

    this.saving.set(true);
    this.fieldErrors.set({});

    if (this.formMode() === 'create') {
      const request: PersonnelCreateRequest = {
        matricule: raw.matricule ?? '',
        firstName: raw.firstName ?? '',
        lastName: raw.lastName ?? '',
        rank: raw.rank ?? 'SOLDAT',
        baseSalary: Number(raw.baseSalary ?? 0),
        unitId: raw.unitId,
        skills,
        type: raw.type ?? 'SOLDAT',
        specialty: raw.type === 'SOLDAT' ? raw.specialty : null,
        commandLevel: raw.type === 'OFFICIER' ? raw.commandLevel : null
      };
      this.api.create(request).subscribe({
        next: detail => this.afterSave(detail, 'Militaire créé', true),
        error: error => this.afterSaveError(error)
      });
    } else {
      const request: PersonnelUpdateRequest = {
        firstName: raw.firstName ?? '',
        lastName: raw.lastName ?? '',
        rank: raw.rank ?? 'SOLDAT',
        baseSalary: Number(raw.baseSalary ?? 0),
        unitId: raw.unitId,
        skills,
        specialty: this.selectedType() === 'SOLDAT' ? raw.specialty : null,
        commandLevel: this.selectedType() === 'OFFICIER' ? raw.commandLevel : null
      };
      const id = this.editingId();
      if (id == null) {
        this.saving.set(false);
        return;
      }
      this.api.update(id, request).subscribe({
        next: detail => this.afterSave(detail, 'Fiche mise à jour'),
        error: error => this.afterSaveError(error)
      });
    }
  }

  private afterSave(detail: PersonnelDetail, message: string, created = false): void {
    this.saving.set(false);
    this.formOpen.set(false);
    this.notifications.success(`${message} : ${detail.rankLabel} ${detail.fullName}`);
    this.load();
    this.workflow.show(
      created ? personnelCreateTrace(detail) : personnelUpdateTrace(detail)
    );
  }

  private afterSaveError(error: unknown): void {
    this.saving.set(false);
    const apiError = extractApiError(error);
    if (apiError?.fieldErrors) {
      this.fieldErrors.set(apiError.fieldErrors);
    }
  }

  askDelete(person: PersonnelSummary): void {
    this.deleteTarget.set(person);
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
        this.notifications.success(`Militaire supprimé : ${target.fullName}`);
        this.load();
        this.workflow.show(personnelDeleteTrace(target));
      },
      error: () => this.deleting.set(false)
    });
  }

  toggleActive(person: PersonnelSummary): void {
    this.api.setActive(person.id, !person.active).subscribe({
      next: detail => {
        this.notifications.success(
          `${detail.fullName} est maintenant ${detail.active ? 'actif' : 'inactif'}`
        );
        this.load();
        this.workflow.show(personnelActiveTrace(detail));
      }
    });
  }

  openPromote(person: PersonnelSummary): void {
    this.promotePolicy.set('standardPromotionPolicy');
    this.api.get(person.id).subscribe(detail => this.promoteTarget.set(detail));
  }

  closePromote(): void {
    this.promoteTarget.set(null);
  }

  confirmPromote(): void {
    const target = this.promoteTarget();
    if (!target) {
      return;
    }
    this.promoting.set(true);
    this.api.promote(target.id, this.promotePolicy()).subscribe({
      next: result => {
        this.promoting.set(false);
        this.promoteTarget.set(null);
        this.notifications.success(
          `${result.personnel.fullName} : ${this.rankLabels[result.previousRank]} → ${this.rankLabels[result.newRank]}`
        );
        this.load();
        this.workflow.show(personnelPromoteTrace(result));
      },
      error: () => this.promoting.set(false)
    });
  }

  fieldError(name: string): string | null {
    return this.fieldErrors()[name] ?? null;
  }

  badgeForActive(active: boolean): string {
    return active ? 'badge badge--green' : 'badge badge--red';
  }

  categoryClass(category: PersonnelType): string {
    return category === 'OFFICIER' ? 'badge badge--dark' : 'badge badge--neutral';
  }

  trackById(_index: number, person: PersonnelSummary): number {
    return person.id;
  }
}
