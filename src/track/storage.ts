import type {
  DefenseStatus,
  ModuleCompletionStatus,
  ModuleProgress,
  ScenarioProgress,
  TrackModule,
  TrackModuleId,
  TrackOptionId,
  TrackState,
  TrackSummary,
} from './types';
import { ALL_TRACK_MODULE_IDS } from './types';

export const TRACK_STORAGE_KEY = 'logic_sprint_arch_track_v1';
export const TRACK_SCHEMA_VERSION = 1;

function getLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch (err) {
    console.warn('[logic-sprint] Failed to access localStorage:', err);
  }
  return null;
}

export function createInitialModuleProgress(): ModuleProgress {
  return {
    readCompleted: false,
    scenarios: {},
    defenseStatus: 'unstarted',
    updatedAt: null,
  };
}

export function createInitialTrackState(): TrackState {
  const modules = {} as Record<TrackModuleId, ModuleProgress>;
  for (const id of ALL_TRACK_MODULE_IDS) {
    modules[id] = createInitialModuleProgress();
  }
  return {
    schemaVersion: TRACK_SCHEMA_VERSION,
    modules,
  };
}

export function loadTrackState(): TrackState {
  const storage = getLocalStorage();
  if (!storage) {
    return createInitialTrackState();
  }

  try {
    const raw = storage.getItem(TRACK_STORAGE_KEY);
    if (!raw) {
      return createInitialTrackState();
    }

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== TRACK_SCHEMA_VERSION ||
      !parsed.modules ||
      typeof parsed.modules !== 'object'
    ) {
      return createInitialTrackState();
    }

    const validDefenseStatuses = new Set<DefenseStatus>(['unstarted', 'review', 'mastered']);
    const validOptionIds = new Set<TrackOptionId>(['A', 'B', 'C']);

    const modules = {} as Record<TrackModuleId, ModuleProgress>;

    for (const moduleId of ALL_TRACK_MODULE_IDS) {
      const rawMod = parsed.modules[moduleId];
      if (!rawMod || typeof rawMod !== 'object') {
        modules[moduleId] = createInitialModuleProgress();
        continue;
      }

      const readCompleted = Boolean(rawMod.readCompleted);
      const defenseStatus: DefenseStatus = validDefenseStatuses.has(rawMod.defenseStatus)
        ? rawMod.defenseStatus
        : 'unstarted';
      const updatedAt = typeof rawMod.updatedAt === 'string' ? rawMod.updatedAt : null;

      const scenarios: Record<string, ScenarioProgress> = {};
      if (rawMod.scenarios && typeof rawMod.scenarios === 'object') {
        for (const [scenarioId, rawScenario] of Object.entries(rawMod.scenarios)) {
          if (!rawScenario || typeof rawScenario !== 'object') {
            continue;
          }
          const scen = rawScenario as Partial<ScenarioProgress>;
          const attempts =
            typeof scen.attempts === 'number' && Number.isFinite(scen.attempts) && scen.attempts >= 0
              ? Math.floor(scen.attempts)
              : 0;
          const correctEver = Boolean(scen.correctEver);
          const lastOptionId: TrackOptionId | null =
            scen.lastOptionId && validOptionIds.has(scen.lastOptionId) ? scen.lastOptionId : null;
          const lastCorrect = Boolean(scen.lastCorrect);

          scenarios[scenarioId] = {
            attempts,
            correctEver,
            lastOptionId,
            lastCorrect,
          };
        }
      }

      modules[moduleId] = {
        readCompleted,
        scenarios,
        defenseStatus,
        updatedAt,
      };
    }

    return {
      schemaVersion: TRACK_SCHEMA_VERSION,
      modules,
    };
  } catch (err) {
    console.warn('[logic-sprint] Failed to load track state from storage:', err);
    return createInitialTrackState();
  }
}

export function saveTrackState(state: TrackState): void {
  const storage = getLocalStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(TRACK_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[logic-sprint] Failed to save track state to storage:', err);
  }
}

export function resetTrackState(): TrackState {
  const fresh = createInitialTrackState();
  saveTrackState(fresh);
  return fresh;
}

export function markModuleRead(
  state: TrackState,
  moduleId: TrackModuleId,
  now = new Date(),
): TrackState {
  const prevModule = state.modules[moduleId] ?? createInitialModuleProgress();
  const nextState: TrackState = {
    ...state,
    modules: {
      ...state.modules,
      [moduleId]: {
        ...prevModule,
        readCompleted: true,
        updatedAt: now.toISOString(),
      },
    },
  };
  saveTrackState(nextState);
  return nextState;
}

export function recordScenarioAnswer(
  state: TrackState,
  moduleId: TrackModuleId,
  scenarioId: string,
  selectedOptionId: TrackOptionId,
  correctOptionId: TrackOptionId,
  now = new Date(),
): TrackState {
  const prevModule = state.modules[moduleId] ?? createInitialModuleProgress();
  const prevScenario = prevModule.scenarios[scenarioId];

  const isCorrect = selectedOptionId === correctOptionId;
  const attempts = (prevScenario?.attempts ?? 0) + 1;
  const correctEver = Boolean(prevScenario?.correctEver) || isCorrect;
  const lastOptionId = selectedOptionId;
  const lastCorrect = isCorrect;

  const nextModule: ModuleProgress = {
    ...prevModule,
    scenarios: {
      ...prevModule.scenarios,
      [scenarioId]: {
        attempts,
        correctEver,
        lastOptionId,
        lastCorrect,
      },
    },
    updatedAt: now.toISOString(),
  };

  const nextState: TrackState = {
    ...state,
    modules: {
      ...state.modules,
      [moduleId]: nextModule,
    },
  };

  saveTrackState(nextState);
  return nextState;
}

export function setDefenseStatus(
  state: TrackState,
  moduleId: TrackModuleId,
  status: DefenseStatus,
  now = new Date(),
): TrackState {
  const prevModule = state.modules[moduleId] ?? createInitialModuleProgress();
  const nextModule: ModuleProgress = {
    ...prevModule,
    defenseStatus: status,
    updatedAt: now.toISOString(),
  };

  const nextState: TrackState = {
    ...state,
    modules: {
      ...state.modules,
      [moduleId]: nextModule,
    },
  };

  saveTrackState(nextState);
  return nextState;
}

export function getModuleStatus(
  module: TrackModule,
  state: TrackState,
): ModuleCompletionStatus {
  const progress = state.modules[module.id];
  if (!progress) {
    return 'not_started';
  }

  const allScenariosMastered =
    module.scenarios.length > 0 &&
    module.scenarios.every((s) => progress.scenarios[s.id]?.correctEver === true);

  if (allScenariosMastered && progress.defenseStatus === 'mastered') {
    return 'completed';
  }

  const hasAnyAttempts = Object.values(progress.scenarios).some((s) => s.attempts > 0);
  if (
    progress.readCompleted ||
    hasAnyAttempts ||
    progress.defenseStatus !== 'unstarted'
  ) {
    return 'in_progress';
  }

  return 'not_started';
}

export function getTrackSummary(
  modules: readonly TrackModule[],
  state: TrackState,
): TrackSummary {
  const sortedModules = [...modules].sort((a, b) => a.order - b.order);

  let completedModules = 0;
  let inProgressModules = 0;
  let totalScenarios = 0;
  let masteredScenarios = 0;
  let masteredDefenses = 0;

  let firstInProgressId: TrackModuleId | null = null;
  let firstNotStartedId: TrackModuleId | null = null;

  for (const mod of sortedModules) {
    const status = getModuleStatus(mod, state);
    if (status === 'completed') {
      completedModules++;
    } else if (status === 'in_progress') {
      inProgressModules++;
      if (!firstInProgressId) {
        firstInProgressId = mod.id;
      }
    } else {
      if (!firstNotStartedId) {
        firstNotStartedId = mod.id;
      }
    }

    const progress = state.modules[mod.id];
    if (progress?.defenseStatus === 'mastered') {
      masteredDefenses++;
    }

    for (const scenario of mod.scenarios) {
      totalScenarios++;
      if (progress?.scenarios[scenario.id]?.correctEver) {
        masteredScenarios++;
      }
    }
  }

  const nextRecommendedModuleId =
    firstInProgressId ??
    firstNotStartedId ??
    sortedModules[0]?.id ??
    'boundaries-modeling';

  return {
    totalModules: sortedModules.length,
    completedModules,
    inProgressModules,
    totalScenarios,
    masteredScenarios,
    masteredDefenses,
    nextRecommendedModuleId,
  };
}
