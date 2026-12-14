export type TrackModuleId =
  | 'boundaries-modeling'
  | 'data-consistency'
  | 'cache-concurrency'
  | 'messaging-composition'
  | 'resilience-devops'
  | 'production-security'
  | 'applied-ai-production'
  | 'introvert-tech-leadership';

export const ALL_TRACK_MODULE_IDS: readonly TrackModuleId[] = [
  'boundaries-modeling',
  'data-consistency',
  'cache-concurrency',
  'messaging-composition',
  'resilience-devops',
  'production-security',
  'applied-ai-production',
  'introvert-tech-leadership',
] as const;

export type TrackOptionId = 'A' | 'B' | 'C';

export interface DecisionOption {
  id: TrackOptionId;
  label: string;
}

export interface DecisionScenario {
  id: string;
  title: string;
  context: string;
  options: [DecisionOption, DecisionOption, DecisionOption];
  correctOptionId: TrackOptionId;
  whyNaiveBreaks: string;
  seniorComposition: string;
}

export interface DefenseAnchors {
  contextPain: string;
  decisionTradeoff: string;
  mitigationOps: string;
}

export interface DefenseDrill {
  pressureQuestion: string;
  anchors: DefenseAnchors;
  pitfallToAvoid: string;
}

export interface StopCondition {
  mustMaster: string[];
  rabbitHoleTraps: string[];
}

export interface TrackModule {
  id: TrackModuleId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  mentalMap: string;
  productionPain: string;
  aiEraShift: string;
  stopCondition: StopCondition;
  scenarios: [DecisionScenario, DecisionScenario, DecisionScenario];
  defense: DefenseDrill;
}

export type DefenseStatus = 'unstarted' | 'review' | 'mastered';
export type ModuleCompletionStatus = 'not_started' | 'in_progress' | 'completed';

export interface ScenarioProgress {
  attempts: number;
  correctEver: boolean;
  lastOptionId: TrackOptionId | null;
  lastCorrect: boolean;
}

export interface ModuleProgress {
  readCompleted: boolean;
  scenarios: Record<string, ScenarioProgress>;
  defenseStatus: DefenseStatus;
  updatedAt: string | null;
}

export interface TrackState {
  schemaVersion: number;
  modules: Record<TrackModuleId, ModuleProgress>;
}

export interface TrackSummary {
  totalModules: number;
  completedModules: number;
  inProgressModules: number;
  totalScenarios: number;
  masteredScenarios: number;
  masteredDefenses: number;
  nextRecommendedModuleId: TrackModuleId;
}
