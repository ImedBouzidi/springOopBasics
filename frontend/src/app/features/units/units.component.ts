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
  UnitType
} from '../../core/models/unit.model';
import { BaseService } from '../../core/services/base.service';
import { NotificationService } from '../../core/services/notification.service';
import { UnitService } from '../../core/services/unit.service';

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
  private readonly fb = inject(FormBuilder);

  readonly unitTypes = UNIT_TYPES;
  readonly unitTypeLabels = UNIT_TYPE_LABELS;

  readonly units = signal<Unit[]>([]);
  readonly bases = signal<Base[]>([]);
  readonly loading = signal(true);

  readonly formOpen = signal(false);
  readonly saving = signal(false);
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
    this.fieldErrors.set({});
    this.form.reset({
      code: '',
      name: '',
      type: 'INFANTERIE',
      baseId: this.bases()[0]?.id ?? null
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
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
    const request: UnitRequest = {
      code: raw.code ?? '',
      name: raw.name ?? '',
      type: raw.type ?? 'INFANTERIE',
      baseId: raw.baseId
    };
    this.saving.set(true);
    this.fieldErrors.set({});
    this.api.create(request).subscribe({
      next: unit => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.notifications.success(`Unité créée : ${unit.code} — ${unit.name}`);
        this.load();
      },
      error: error => {
        this.saving.set(false);
        const apiError = extractApiError(error);
        if (apiError?.fieldErrors) {
          this.fieldErrors.set(apiError.fieldErrors);
        }
      }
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
      },
      error: () => this.deleting.set(false)
    });
  }

  fieldError(name: string): string | null {
    return this.fieldErrors()[name] ?? null;
  }
}
