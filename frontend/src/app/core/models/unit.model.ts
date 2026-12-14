export type UnitType =
  | 'INFANTERIE'
  | 'BLINDEE'
  | 'AERIENNE'
  | 'NAVALE'
  | 'MEDICALE'
  | 'LOGISTIQUE'
  | 'RENSEIGNEMENT';

export const UNIT_TYPES: UnitType[] = [
  'INFANTERIE', 'BLINDEE', 'AERIENNE', 'NAVALE',
  'MEDICALE', 'LOGISTIQUE', 'RENSEIGNEMENT'
];

export const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  INFANTERIE: 'Infanterie',
  BLINDEE: 'Blindée',
  AERIENNE: 'Aérienne',
  NAVALE: 'Navale',
  MEDICALE: 'Médicale',
  LOGISTIQUE: 'Logistique',
  RENSEIGNEMENT: 'Renseignement'
};

export interface Unit {
  id: number;
  code: string;
  name: string;
  type: UnitType;
  typeLabel: string;
  baseId: number;
  baseCode: string;
  baseName: string;
  personnelCount: number;
  missionCount: number;
}

export interface UnitRequest {
  code: string;
  name: string;
  type: UnitType;
  baseId: number;
}

export interface UnitUpdateRequest {
  name: string;
  type: UnitType;
  baseId: number;
}
