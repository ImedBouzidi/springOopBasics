import { PersonnelSummary } from './personnel.model';

export type MissionStatus = 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
export type MissionPriority = 'BASSE' | 'NORMALE' | 'HAUTE' | 'CRITIQUE';

export const MISSION_PRIORITIES: MissionPriority[] = ['BASSE', 'NORMALE', 'HAUTE', 'CRITIQUE'];

export const MISSION_PRIORITY_LABELS: Record<MissionPriority, string> = {
  BASSE: 'Basse',
  NORMALE: 'Normale',
  HAUTE: 'Haute',
  CRITIQUE: 'Critique'
};

export const MISSION_STATUS_LABELS: Record<MissionStatus, string> = {
  PLANIFIEE: 'Planifiée',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée'
};

export interface MissionSummary {
  id: number;
  code: string;
  title: string;
  status: MissionStatus;
  statusLabel: string;
  priority: MissionPriority;
  priorityLabel: string;
  startDate: string | null;
  endDate: string | null;
  unitId: number;
  unitCode: string;
  unitName: string;
  assignedCount: number;
}

export interface MissionDetail {
  id: number;
  code: string;
  title: string;
  description: string | null;
  status: MissionStatus;
  statusLabel: string;
  priority: MissionPriority;
  priorityLabel: string;
  startDate: string | null;
  endDate: string | null;
  cancellationReason: string | null;
  unitId: number;
  unitCode: string;
  unitName: string;
  assignedPersonnel: PersonnelSummary[];
  version: number;
}

export interface MissionRequest {
  code: string;
  title: string;
  description: string;
  priority: MissionPriority;
  startDate: string | null;
  endDate: string | null;
  unitId: number;
}

export interface MissionUpdateRequest {
  title: string;
  description: string;
  priority: MissionPriority;
  startDate: string | null;
  endDate: string | null;
  unitId: number;
}
