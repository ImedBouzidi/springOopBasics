export interface StructureCard {
  name: string;
  family: string;
  usage: string;
  complexity: string;
  explanation: string;
  demoSize: number;
}

export interface StructureDemo {
  title: string;
  introduction: string;
  structures: StructureCard[];
  patrolOrder: string[];
  priorityOrder: string[];
  personnelByRank: Record<string, number>;
  uniqueSkills: string[];
  orderedSkills: string[];
  personnelByMatricule: Record<string, string>;
  conclusion: string;
}

export interface OopPillar {
  name: string;
  simpleExplanation: string;
  codeExample: string;
  liveExample: string;
}

export interface OopDemo {
  title: string;
  introduction: string;
  pillars: OopPillar[];
  polymorphicRoster: string[];
}
