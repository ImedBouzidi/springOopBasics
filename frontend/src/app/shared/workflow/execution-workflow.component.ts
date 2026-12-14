import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { WorkflowTrace } from './workflow.model';

const STEP_MS = 6000;
const TICK_MS = 100;

/**
 * Fenêtre de traçage d'exécution, partagée par tous les écrans.
 *
 * <p>Le composant ne connaît pas le métier : il reçoit une {@link WorkflowTrace}
 * et gère seulement l'affichage, l'auto-avance et les commandes (précédent,
 * pause, suivant). Chaque étape rejoue le code réellement exécuté.</p>
 */
@Component({
  selector: 'app-execution-workflow',
  standalone: true,
  templateUrl: './execution-workflow.component.html',
  styleUrl: './execution-workflow.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExecutionWorkflowComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  readonly trace = input<WorkflowTrace | null>(null);
  readonly closed = output<void>();

  readonly index = signal(0);
  readonly playing = signal(false);
  readonly progress = signal(0);
  readonly playbackId = signal(0);

  readonly steps = computed(() => this.trace()?.steps ?? []);
  readonly step = computed(() => this.steps()[this.index()] ?? null);
  readonly lines = computed(() => (this.step()?.code ?? '').split('\n'));
  readonly isLast = computed(() => this.steps().length === 0 || this.index() >= this.steps().length - 1);
  readonly finished = computed(() => this.isLast() && this.progress() >= 100);
  readonly panelKey = computed(() => `${this.playbackId()}:${this.index()}`);
  readonly lineKey = (lineIndex: number): string =>
    `${this.playbackId()}:${this.index()}:${lineIndex}`;

  private timer: ReturnType<typeof setInterval> | null = null;
  private elapsed = 0;

  constructor() {
    effect(() => {
      const trace = this.trace();
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) {
        return;
      }
      if (trace) {
        // Une nouvelle trace remplace la précédente et repart de l'étape 1.
        this.restart();
        if (!dialog.open) {
          dialog.showModal();
        }
      } else if (dialog.open) {
        dialog.close();
        this.stopTimer();
      }
    });

    this.destroyRef.onDestroy(() => this.stopTimer());
  }

  goTo(step: number): void {
    const max = Math.max(this.steps().length - 1, 0);
    this.index.set(Math.min(Math.max(step, 0), max));
    this.elapsed = 0;
    this.progress.set(0);
  }

  previous(): void {
    this.goTo(this.index() - 1);
  }

  next(): void {
    if (this.index() < this.steps().length - 1) {
      this.goTo(this.index() + 1);
      return;
    }
    this.progress.set(100);
    this.playing.set(false);
    this.close();
  }

  togglePlay(): void {
    if (this.finished()) {
      this.restart();
      return;
    }
    this.playing.update(value => !value);
  }

  close(): void {
    this.closed.emit();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialogRef()?.nativeElement) {
      this.close();
    }
  }

  private restart(): void {
    this.playbackId.update(id => id + 1);
    this.index.set(0);
    this.elapsed = 0;
    this.progress.set(0);
    this.playing.set(true);
    this.startTimer();
  }

  private startTimer(): void {
    this.stopTimer();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.trace() || !this.playing() || this.steps().length === 0) {
      return;
    }
    this.elapsed += TICK_MS;
    const percent = Math.min(100, (this.elapsed / STEP_MS) * 100);
    this.progress.set(percent);
    if (percent < 100) {
      return;
    }
    if (this.index() < this.steps().length - 1) {
      this.goTo(this.index() + 1);
    } else {
      this.playing.set(false);
    }
  }
}
