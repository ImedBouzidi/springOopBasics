/**
 * Étape du parcours animé : un extrait de code réellement exécuté, sa source
 * et l'explication associée.
 */
export interface WorkflowStep {
  label: string;
  title: string;
  explanation: string;
  code: string;
  source: string;
  status: string;
}

/** Trace complète affichée dans la fenêtre de parcours. */
export interface WorkflowTrace {
  /** CONSULTATION, CRÉATION, MISE À JOUR, SUPPRESSION, PROMOTION… */
  operation: string;
  title: string;
  subject: string;
  subtitle?: string;
  steps: WorkflowStep[];
}

export function workflowTrace(
  operation: string,
  title: string,
  subject: string,
  steps: WorkflowStep[],
  subtitle?: string
): WorkflowTrace {
  return { operation, title, subject, steps, subtitle };
}
