export type Rank =
  | 'SOLDAT'
  | 'CAPORAL'
  | 'SERGENT'
  | 'LIEUTENANT'
  | 'CAPITAINE'
  | 'COMMANDANT'
  | 'COLONEL'
  | 'GENERAL';

export const RANKS: Rank[] = [
  'SOLDAT', 'CAPORAL', 'SERGENT', 'LIEUTENANT',
  'CAPITAINE', 'COMMANDANT', 'COLONEL', 'GENERAL'
];

export const RANK_LABELS: Record<Rank, string> = {
  SOLDAT: 'Soldat',
  CAPORAL: 'Caporal',
  SERGENT: 'Sergent',
  LIEUTENANT: 'Lieutenant',
  CAPITAINE: 'Capitaine',
  COMMANDANT: 'Commandant',
  COLONEL: 'Colonel',
  GENERAL: 'Général'
};

export type PersonnelType = 'SOLDAT' | 'OFFICIER';

export type Specialty =
  | 'INFANTERIE'
  | 'BLINDES'
  | 'ARTILLERIE'
  | 'TRANSMISSION'
  | 'GENIE'
  | 'MEDICAL'
  | 'RENSEIGNEMENT'
  | 'LOGISTIQUE'
  | 'PILOTAGE';

export const SPECIALTIES: Specialty[] = [
  'INFANTERIE', 'BLINDES', 'ARTILLERIE', 'TRANSMISSION', 'GENIE',
  'MEDICAL', 'RENSEIGNEMENT', 'LOGISTIQUE', 'PILOTAGE'
];

export const SPECIALTY_LABELS: Record<Specialty, string> = {
  INFANTERIE: 'Infanterie',
  BLINDES: 'Blindés',
  ARTILLERIE: 'Artillerie',
  TRANSMISSION: 'Transmission',
  GENIE: 'Génie',
  MEDICAL: 'Médical',
  RENSEIGNEMENT: 'Renseignement',
  LOGISTIQUE: 'Logistique',
  PILOTAGE: 'Pilotage'
};

export interface PersonnelSummary {
  id: number;
  matricule: string;
  fullName: string;
  rank: Rank;
  rankLabel: string;
  category: PersonnelType;
  unitCode: string;
  unitName: string;
  active: boolean;
  monthlyAllowance: number;
}

export interface PersonnelDetail {
  id: number;
  matricule: string;
  firstName: string;
  lastName: string;
  fullName: string;
  rank: Rank;
  rankLabel: string;
  category: PersonnelType;
  baseSalary: number;
  monthlyAllowance: number;
  active: boolean;
  unitId: number;
  unitCode: string;
  unitName: string;
  baseName: string;
  skills: string[];
  specialty: Specialty | null;
  specialtyLabel: string | null;
  commandLevel: number | null;
  staffOfficer: boolean | null;
  equipmentSerial: string | null;
  equipmentType: string | null;
  equipmentCondition: string | null;
  version: number;
}

export interface PersonnelCreateRequest {
  matricule: string;
  firstName: string;
  lastName: string;
  rank: Rank;
  baseSalary: number;
  unitId: number;
  skills: string[];
  type: PersonnelType;
  specialty?: Specialty | null;
  commandLevel?: number | null;
}

export interface PersonnelUpdateRequest {
  firstName: string;
  lastName: string;
  rank: Rank;
  baseSalary: number;
  unitId: number;
  skills: string[];
  specialty?: Specialty | null;
  commandLevel?: number | null;
}

export interface PromotionResponse {
  personnel: PersonnelDetail;
  policy: string;
  previousRank: Rank;
  newRank: Rank;
}
