import { Injectable, signal } from '@angular/core';
import { WorkflowTrace } from './workflow.model';

/**
 * Point d'entrée unique du parcours animé.
 *
 * <p>Les écrans métier appellent {@link show} après une opération réussie.
 * L'hôte {@code app-execution-workflow}, monté une seule fois dans le shell,
 * observe le signal et ouvre la boîte de dialogue. Un écran n'a donc ni à
 * importer ni à positionner le composant d'affichage.</p>
 */
@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private readonly traceSignal = signal<WorkflowTrace | null>(null);

  readonly trace = this.traceSignal.asReadonly();

  show(trace: WorkflowTrace): void {
    this.traceSignal.set(trace);
  }

  close(): void {
    this.traceSignal.set(null);
  }
}
