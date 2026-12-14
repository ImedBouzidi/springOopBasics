import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { extractApiError } from '../../core/http/api-error.util';
import { Base } from '../../core/models/base.model';
import {
  UNIT_TYPE_LABELS,
  UNIT_TYPES,
  Unit,
  UnitRequest,
  UnitUpdateRequest,
  UnitType
} from '../../core/models/unit.model';
import { BaseService } from '../../core/services/base.service';
import { NotificationService } from '../../core/services/notification.service';
import { UnitService } from '../../core/services/unit.service';
import { WorkflowService } from '../../shared/workflow/workflow.service';
import {
  unitCreateTrace,
  unitDeleteTrace,
  unitReadTrace,
  unitUpdateTrace
} from '../../shared/workflow/steps/unit.steps';

@Component({
  selector: 'app-units',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './units.component.html',
  styleUrl: './units.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnitsComponent implements OnInit {
  private readonly api = inject(UnitService);
  private readonly baseApi = inject(BaseService);
  private readonly notifications = inject(NotificationService);
  private readonly workflow = inject(WorkflowService);
  private readonly fb = inject(FormBuilder);

  readonly unitTypes = UNIT_TYPES;
  readonly unitTypeLabels = UNIT_TYPE_LABELS;

  readonly units = signal<Unit[]>([]);
  readonly bases = signal<Base[]>([]);
  readonly loading = signal(true);

  readonly formOpen = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly deleteTarget = signal<Unit | null>(null);
  readonly deleting = signal(false);

  readonly totals = computed(() => {
    const list = this.units();
    return {
      units: list.length,
      personnel: list.reduce((sum, unit) => sum + unit.personnelCount, 0),
      missions: list.reduce((sum, unit) => sum + unit.missionCount, 0)
    };
  });

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(20)]],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['INFANTERIE' as UnitType, Validators.required],
    baseId: this.fb.control<number | null>(null, Validators.required)
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      units: this.api.list(),
      bases: this.baseApi.list()
    }).subscribe({
      next: ({ units, bases }) => {
        this.units.set(units);
        this.bases.set(bases);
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
      name: '',
      type: 'INFANTERIE',
      baseId: this.bases()[0]?.id ?? null
    });
    this.form.controls.code.enable();
    this.formOpen.set(true);
  }

  openEdit(unit: Unit): void {
    this.editingId.set(unit.id);
    this.fieldErrors.set({});
    this.form.reset({
      code: unit.code,
      name: unit.name,
      type: unit.type,
      baseId: unit.baseId
    });
    this.form.controls.code.disable();
    this.formOpen.set(true);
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
    if (raw.baseId == null) {
      return;
    }

    this.saving.set(true);
    this.fieldErrors.set({});
    const id = this.editingId();

    if (id == null) {
      const request: UnitRequest = {
        code: raw.code ?? '',
        name: raw.name ?? '',
        type: raw.type ?? 'INFANTERIE',
        baseId: raw.baseId
      };
      this.api.create(request).subscribe({
        next: unit => {
          this.saving.set(false);
          this.formOpen.set(false);
          this.notifications.success(`Unité créée : ${unit.code} — ${unit.name}`);
          this.load();
          this.workflow.show(unitCreateTrace(unit));
        },
        error: error => this.afterSaveError(error)
      });
      return;
    }

    const request: UnitUpdateRequest = {
      name: raw.name ?? '',
      type: raw.type ?? 'INFANTERIE',
      baseId: raw.baseId
    };
    this.api.update(id, request).subscribe({
      next: unit => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.form.controls.code.enable();
        this.notifications.success(`Unité mise à jour : ${unit.code} — ${unit.name}`);
        this.load();
        this.workflow.show(unitUpdateTrace(unit));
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

  readUnit(unit: Unit): void {
    this.api.get(unit.id).subscribe({
      next: detail => this.workflow.show(unitReadTrace(detail))
    });
  }

  askDelete(unit: Unit): void {
    this.deleteTarget.set(unit);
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
        this.notifications.success(`Unité supprimée : ${target.code}`);
        this.load();
        this.workflow.show(unitDeleteTrace(target));
      },
      error: () => this.deleting.set(false)
    });
  }

  fieldError(name: string): string | null {
    return this.fieldErrors()[name] ?? null;
  }
}
