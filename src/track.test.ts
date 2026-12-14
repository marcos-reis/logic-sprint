import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_TRACK_MODULE_IDS,
  TRACK_MODULES,
  TRACK_SCHEMA_VERSION,
  TRACK_STORAGE_KEY,
  createInitialTrackState,
  getModuleStatus,
  getTrackSummary,
  loadTrackState,
  markModuleRead,
  recordScenarioAnswer,
  resetTrackState,
  saveTrackState,
  setDefenseStatus,
  type TrackModule,
  type TrackOptionId,
} from './track';

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

describe('Track Catalog Integrity (Spec Acceptance #1)', () => {
  it('exposes exactly 8 ordered modules matching ALL_TRACK_MODULE_IDS without duplicates', () => {
    expect(TRACK_MODULES.length).toBe(8);
    expect(ALL_TRACK_MODULE_IDS.length).toBe(8);

    const ids = TRACK_MODULES.map((m) => m.id);
    expect(ids).toEqual([...ALL_TRACK_MODULE_IDS]);
    expect(new Set(ids).size).toBe(8);

    const orders = TRACK_MODULES.map((m) => m.order);
    expect(orders).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('validates every module has non-empty core content, Stop Condition, 3 valid scenarios and 90s defense', () => {
    const allScenarioIds = new Set<string>();
    const correctOptionDistribution: Record<TrackOptionId, number> = { A: 0, B: 0, C: 0 };

    for (const mod of TRACK_MODULES) {
      expect(mod.title.trim().length).toBeGreaterThan(3);
      expect(mod.shortTitle.trim().length).toBeGreaterThan(2);
      expect(mod.subtitle.trim().length).toBeGreaterThan(5);
      expect(mod.estimatedMinutes).toBeGreaterThan(0);

      expect(mod.mentalMap.trim().length).toBeGreaterThan(20);
      expect(mod.productionPain.trim().length).toBeGreaterThan(20);
      expect(mod.aiEraShift.trim().length).toBeGreaterThan(20);

      expect(mod.stopCondition.mustMaster.length).toBeGreaterThanOrEqual(3);
      for (const item of mod.stopCondition.mustMaster) {
        expect(item.trim().length).toBeGreaterThan(5);
      }

      expect(mod.stopCondition.rabbitHoleTraps.length).toBeGreaterThanOrEqual(3);
      for (const trap of mod.stopCondition.rabbitHoleTraps) {
        expect(trap.trim().length).toBeGreaterThan(5);
      }

      expect(mod.scenarios.length).toBe(3);
      for (const scenario of mod.scenarios) {
        expect(scenario.id.trim().length).toBeGreaterThan(2);
        expect(allScenarioIds.has(scenario.id)).toBe(false);
        allScenarioIds.add(scenario.id);

        expect(scenario.title.trim().length).toBeGreaterThan(3);
        expect(scenario.context.trim().length).toBeGreaterThan(20);
        expect(scenario.whyNaiveBreaks.trim().length).toBeGreaterThan(20);
        expect(scenario.seniorComposition.trim().length).toBeGreaterThan(20);

        expect(scenario.options.length).toBe(3);
        const optionIds = scenario.options.map((o) => o.id);
        expect(optionIds).toEqual(['A', 'B', 'C']);
        for (const opt of scenario.options) {
          expect(opt.label.trim().length).toBeGreaterThan(5);
        }

        expect(optionIds).toContain(scenario.correctOptionId);
        correctOptionDistribution[scenario.correctOptionId] += 1;
      }

      expect(mod.defense.pressureQuestion.trim().length).toBeGreaterThan(15);
      expect(mod.defense.anchors.contextPain.trim().length).toBeGreaterThan(15);
      expect(mod.defense.anchors.decisionTradeoff.trim().length).toBeGreaterThan(15);
      expect(mod.defense.anchors.mitigationOps.trim().length).toBeGreaterThan(15);
      expect(mod.defense.pitfallToAvoid.trim().length).toBeGreaterThan(15);
    }

    expect(allScenarioIds.size).toBe(24);
    // Avoid degenerate catalogs where all answers fall on the same letter
    expect(correctOptionDistribution.A).toBeGreaterThanOrEqual(4);
    expect(correctOptionDistribution.B).toBeGreaterThanOrEqual(4);
    expect(correctOptionDistribution.C).toBeGreaterThanOrEqual(4);
  });
});

describe('Track Progress Rules & Completion State Machine (Spec Acceptance #2)', () => {
  const firstModule: TrackModule = TRACK_MODULES[0];
  const secondModule: TrackModule = TRACK_MODULES[1];

  function completeModule(
    initialState: ReturnType<typeof createInitialTrackState>,
    mod: TrackModule,
  ) {
    let state = markModuleRead(initialState, mod.id, new Date('2026-12-14T10:00:00Z'));
    for (const sc of mod.scenarios) {
      state = recordScenarioAnswer(
        state,
        mod.id,
        sc.id,
        sc.correctOptionId,
        sc.correctOptionId,
        new Date('2026-12-14T10:05:00Z'),
      );
    }
    state = setDefenseStatus(state, mod.id, 'mastered', new Date('2026-12-14T10:10:00Z'));
    return state;
  }

  it('starts every module as not_started and recommends module 1', () => {
    const state = createInitialTrackState();
    for (const mod of TRACK_MODULES) {
      expect(getModuleStatus(mod, state)).toBe('not_started');
    }

    const summary = getTrackSummary(TRACK_MODULES, state);
    expect(summary).toEqual({
      totalModules: 8,
      completedModules: 0,
      inProgressModules: 0,
      totalScenarios: 24,
      masteredScenarios: 0,
      masteredDefenses: 0,
      nextRecommendedModuleId: firstModule.id,
    });
  });

  it('requires BOTH all scenarios correctEver AND defense mastered to reach completed', () => {
    let state = createInitialTrackState();

    // Only read -> in_progress
    state = markModuleRead(state, firstModule.id);
    expect(getModuleStatus(firstModule, state)).toBe('in_progress');

    // All 3 scenarios right, defense still unstarted -> in_progress
    for (const sc of firstModule.scenarios) {
      state = recordScenarioAnswer(
        state,
        firstModule.id,
        sc.id,
        sc.correctOptionId,
        sc.correctOptionId,
      );
    }
    expect(getModuleStatus(firstModule, state)).toBe('in_progress');

    // Defense set to review -> still in_progress
    state = setDefenseStatus(state, firstModule.id, 'review');
    expect(getModuleStatus(firstModule, state)).toBe('in_progress');

    // Defense mastered -> completed
    state = setDefenseStatus(state, firstModule.id, 'mastered');
    expect(getModuleStatus(firstModule, state)).toBe('completed');

    // Reverting defense to review must move status back to in_progress
    state = setDefenseStatus(state, firstModule.id, 'review');
    expect(getModuleStatus(firstModule, state)).toBe('in_progress');

    // Defense mastered with only 2/3 scenarios mastered -> still in_progress
    let partial = createInitialTrackState();
    partial = recordScenarioAnswer(
      partial,
      secondModule.id,
      secondModule.scenarios[0].id,
      secondModule.scenarios[0].correctOptionId,
      secondModule.scenarios[0].correctOptionId,
    );
    partial = recordScenarioAnswer(
      partial,
      secondModule.id,
      secondModule.scenarios[1].id,
      secondModule.scenarios[1].correctOptionId,
      secondModule.scenarios[1].correctOptionId,
    );
    partial = setDefenseStatus(partial, secondModule.id, 'mastered');
    expect(getModuleStatus(secondModule, partial)).toBe('in_progress');
  });

  it('prioritizes in_progress modules over not_started in nextRecommendedModuleId and handles 100% completion', () => {
    let state = completeModule(createInitialTrackState(), firstModule);

    // Module 1 completed -> recommends module 2
    let summary = getTrackSummary(TRACK_MODULES, state);
    expect(summary.completedModules).toBe(1);
    expect(summary.masteredScenarios).toBe(3);
    expect(summary.masteredDefenses).toBe(1);
    expect(summary.nextRecommendedModuleId).toBe(secondModule.id);

    // Start module 4 while module 2 is untouched -> recommends in_progress module 4
    const fourthModule = TRACK_MODULES[3];
    state = markModuleRead(state, fourthModule.id);
    summary = getTrackSummary(TRACK_MODULES, state);
    expect(summary.inProgressModules).toBe(1);
    expect(summary.nextRecommendedModuleId).toBe(fourthModule.id);

    // Complete all 8 modules -> safely falls back to first module
    let allDone = createInitialTrackState();
    for (const mod of TRACK_MODULES) {
      allDone = completeModule(allDone, mod);
    }
    const doneSummary = getTrackSummary(TRACK_MODULES, allDone);
    expect(doneSummary.completedModules).toBe(8);
    expect(doneSummary.inProgressModules).toBe(0);
    expect(doneSummary.masteredScenarios).toBe(24);
    expect(doneSummary.masteredDefenses).toBe(8);
    expect(doneSummary.nextRecommendedModuleId).toBe(firstModule.id);
  });

  it('keeps state immutable and never regresses correctEver when retrying a scenario incorrectly', () => {
    const initial = createInitialTrackState();
    const sc = firstModule.scenarios[0];
    const wrongOption: TrackOptionId = sc.correctOptionId === 'A' ? 'B' : 'A';

    const afterCorrect = recordScenarioAnswer(
      initial,
      firstModule.id,
      sc.id,
      sc.correctOptionId,
      sc.correctOptionId,
    );
    expect(initial.modules[firstModule.id].scenarios[sc.id]).toBeUndefined();
    expect(afterCorrect.modules[firstModule.id].scenarios[sc.id]).toEqual({
      attempts: 1,
      correctEver: true,
      lastOptionId: sc.correctOptionId,
      lastCorrect: true,
    });

    const afterWrongRetry = recordScenarioAnswer(
      afterCorrect,
      firstModule.id,
      sc.id,
      wrongOption,
      sc.correctOptionId,
    );
    // Original snapshot untouched
    expect(afterCorrect.modules[firstModule.id].scenarios[sc.id].attempts).toBe(1);
    expect(afterWrongRetry.modules[firstModule.id].scenarios[sc.id]).toEqual({
      attempts: 2,
      correctEver: true,
      lastOptionId: wrongOption,
      lastCorrect: false,
    });
  });
});

describe('Track Persistence & Edge-Case Resilience (Spec Acceptance #3)', () => {
  let memoryStorage: MemoryStorage;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryStorage,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      configurable: true,
      writable: true,
    });
  });

  it('round-trips saved track state and resets without touching other modules storage keys', () => {
    memoryStorage.setItem('logic_sprint_adaptive_v1', '{"keep":true}');
    memoryStorage.setItem('logic_sprint_fundamentals_v1', '{"keep":true}');

    const mod = TRACK_MODULES[0];
    let state = markModuleRead(createInitialTrackState(), mod.id);
    state = recordScenarioAnswer(
      state,
      mod.id,
      mod.scenarios[0].id,
      mod.scenarios[0].correctOptionId,
      mod.scenarios[0].correctOptionId,
    );
    state = setDefenseStatus(state, mod.id, 'review');

    saveTrackState(state);
    const reloaded = loadTrackState();
    expect(reloaded.schemaVersion).toBe(TRACK_SCHEMA_VERSION);
    expect(reloaded.modules[mod.id].readCompleted).toBe(true);
    expect(reloaded.modules[mod.id].defenseStatus).toBe('review');
    expect(reloaded.modules[mod.id].scenarios[mod.scenarios[0].id].correctEver).toBe(true);

    const reset = resetTrackState();
    expect(reset.modules[mod.id].readCompleted).toBe(false);
    expect(loadTrackState().modules[mod.id].readCompleted).toBe(false);

    // Other tabs untouched
    expect(memoryStorage.getItem('logic_sprint_adaptive_v1')).toBe('{"keep":true}');
    expect(memoryStorage.getItem('logic_sprint_fundamentals_v1')).toBe('{"keep":true}');
  });

  it('falls back safely on corrupted JSON, wrong schemaVersion, or storage access failure', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Corrupted JSON
    memoryStorage.setItem(TRACK_STORAGE_KEY, '{invalid-json');
    expect(loadTrackState()).toEqual(createInitialTrackState());

    // Incompatible schemaVersion
    memoryStorage.setItem(
      TRACK_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 999, modules: {} }),
    );
    expect(loadTrackState()).toEqual(createInitialTrackState());

    // Invalid inner values sanitized cleanly
    memoryStorage.setItem(
      TRACK_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: TRACK_SCHEMA_VERSION,
        modules: {
          'boundaries-modeling': {
            readCompleted: 'truthy',
            defenseStatus: 'hacked-status',
            updatedAt: 12345,
            scenarios: {
              'm1-s1': {
                attempts: -10,
                correctEver: true,
                lastOptionId: 'Z',
                lastCorrect: false,
              },
            },
          },
        },
      }),
    );
    const sanitized = loadTrackState();
    expect(sanitized.modules['boundaries-modeling'].readCompleted).toBe(true);
    expect(sanitized.modules['boundaries-modeling'].defenseStatus).toBe('unstarted');
    expect(sanitized.modules['boundaries-modeling'].updatedAt).toBeNull();
    expect(sanitized.modules['boundaries-modeling'].scenarios['m1-s1']).toEqual({
      attempts: 0,
      correctEver: true,
      lastOptionId: null,
      lastCorrect: false,
    });

    // Storage throws SecurityError
    vi.spyOn(memoryStorage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError: storage blocked');
    });
    expect(loadTrackState()).toEqual(createInitialTrackState());
    expect(warnSpy).toHaveBeenCalled();
  });
});
