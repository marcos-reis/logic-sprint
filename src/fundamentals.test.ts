import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ALL_FUNDAMENTAL_STACKS,
  CONCEPTUAL_AXES,
  FUNDAMENTAL_TOPICS,
  FUNDAMENTALS_SCHEMA_VERSION,
  FUNDAMENTALS_STORAGE_KEY,
  STACK_META,
  buildAIPrompt,
  createInitialFundamentalsState,
  getDailyQueue,
  getPendingCountToday,
  getTodayDateString,
  loadFundamentalsState,
  recordReview,
  resetFundamentalsState,
  saveFundamentalsState,
  type ConceptualAxisId,
  type FundamentalTopic,
} from './fundamentals';

describe('Fundamentals Catalog & Axes Integrity', () => {
  it('defines all required conceptual axes with valid metadata', () => {
    expect(CONCEPTUAL_AXES.length).toBe(4);
    const expectedAxisIds: ConceptualAxisId[] = [
      'concurrency_io',
      'memory_allocation_gc',
      'error_fault_tolerance',
      'lifecycle_cancellation',
    ];

    const foundAxisIds = CONCEPTUAL_AXES.map((axis) => axis.id);
    expect(foundAxisIds).toEqual(expectedAxisIds);

    const uniqueIds = new Set(foundAxisIds);
    expect(uniqueIds.size).toBe(CONCEPTUAL_AXES.length);

    for (const axis of CONCEPTUAL_AXES) {
      expect(typeof axis.id).toBe('string');
      expect(axis.id.length).toBeGreaterThan(0);
      expect(typeof axis.title).toBe('string');
      expect(axis.title.trim().length).toBeGreaterThan(0);
      expect(typeof axis.description).toBe('string');
      expect(axis.description.trim().length).toBeGreaterThan(0);
      expect(typeof axis.iconName).toBe('string');
      expect(axis.iconName.trim().length).toBeGreaterThan(0);
    }
  });

  it('contains registered topics including blocking-io-in-async', () => {
    expect(FUNDAMENTAL_TOPICS.length).toBeGreaterThan(0);

    const topicIds = FUNDAMENTAL_TOPICS.map((t) => t.id);
    expect(topicIds).toContain('blocking-io-in-async');

    const uniqueIds = new Set(topicIds);
    expect(uniqueIds.size).toBe(FUNDAMENTAL_TOPICS.length);
  });

  it('validates that every topic has non-empty core fields and a valid axisId', () => {
    const validAxisIds = new Set(CONCEPTUAL_AXES.map((axis) => axis.id));

    for (const topic of FUNDAMENTAL_TOPICS) {
      expect(typeof topic.id).toBe('string');
      expect(topic.id.trim().length).toBeGreaterThan(0);

      expect(typeof topic.title).toBe('string');
      expect(topic.title.trim().length).toBeGreaterThan(0);

      expect(validAxisIds.has(topic.axisId)).toBe(true);

      expect(typeof topic.axisTitle).toBe('string');
      expect(topic.axisTitle.trim().length).toBeGreaterThan(0);

      expect(typeof topic.question).toBe('string');
      expect(topic.question.trim().length).toBeGreaterThan(0);

      expect(typeof topic.metaphor).toBe('string');
      expect(topic.metaphor.trim().length).toBeGreaterThan(0);

      expect(typeof topic.technicalExplanation).toBe('string');
      expect(topic.technicalExplanation.trim().length).toBeGreaterThan(0);

      expect(Array.isArray(topic.tags)).toBe(true);
      expect(topic.tags.length).toBeGreaterThanOrEqual(1);
      for (const tag of topic.tags) {
        expect(typeof tag).toBe('string');
        expect(tag.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('validates that every topic has complete and non-empty metadata for all 4 stacks', () => {
    expect(ALL_FUNDAMENTAL_STACKS).toEqual(['node', 'dotnet', 'python', 'go']);

    for (const topic of FUNDAMENTAL_TOPICS) {
      for (const stack of ALL_FUNDAMENTAL_STACKS) {
        const stackComparison = topic.stacks[stack];
        expect(stackComparison).toBeDefined();
        expect(stackComparison.stack).toBe(stack);

        expect(typeof stackComparison.runtimeMechanism).toBe('string');
        expect(stackComparison.runtimeMechanism.trim().length).toBeGreaterThan(0);

        expect(typeof stackComparison.failureSymptom).toBe('string');
        expect(stackComparison.failureSymptom.trim().length).toBeGreaterThan(0);

        expect(typeof stackComparison.idiomaticFix).toBe('string');
        expect(stackComparison.idiomaticFix.trim().length).toBeGreaterThan(0);

        expect(typeof stackComparison.codeSnippet).toBe('string');
        expect(stackComparison.codeSnippet.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('provides complete STACK_META for every fundamental stack', () => {
    for (const stack of ALL_FUNDAMENTAL_STACKS) {
      const meta = STACK_META[stack];
      expect(meta.id).toBe(stack);
      expect(meta.name.trim().length).toBeGreaterThan(0);
      expect(meta.shortName.trim().length).toBeGreaterThan(0);
      expect(meta.runtimeLabel.trim().length).toBeGreaterThan(0);
      expect(meta.fileExt.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Fundamentals Daily Queue & Spaced Repetition Engine', () => {
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    const localStorageMock = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
      get length() {
        return store.size;
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
    };

    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorageMock,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      writable: true,
      configurable: true,
    });
  });

  it('generates daily queue with target count, accurate dueCount and estimatedMinutes >= 1', () => {
    const state = createInitialFundamentalsState();
    const referenceDate = '2026-11-27';
    const queue = getDailyQueue(state, FUNDAMENTAL_TOPICS, 5, referenceDate);

    expect(queue.items.length).toBeLessThanOrEqual(5);
    expect(queue.items.length).toBe(Math.min(5, FUNDAMENTAL_TOPICS.length));
    expect(queue.dueCount).toBe(FUNDAMENTAL_TOPICS.length);
    expect(queue.totalCount).toBe(queue.items.length);
    expect(queue.estimatedMinutes).toBeGreaterThanOrEqual(1);

    const pending = getPendingCountToday(state, FUNDAMENTAL_TOPICS, referenceDate);
    expect(pending).toBe(FUNDAMENTAL_TOPICS.length);
  });

  it('advances interval along the ladder (1 -> 3 -> 7 -> 14 -> 30 -> 60) on sustained ratings', () => {
    let state = createInitialFundamentalsState();
    const topicId = FUNDAMENTAL_TOPICS[0].id;
    const baseDate = '2026-11-01';

    const ladderSteps = [
      { expectedInterval: 1, nextDate: '2026-11-02' },
      { expectedInterval: 3, nextDate: '2026-11-04' },
      { expectedInterval: 7, nextDate: '2026-11-08' },
      { expectedInterval: 14, nextDate: '2026-11-15' },
      { expectedInterval: 30, nextDate: '2026-12-01' },
      { expectedInterval: 60, nextDate: '2026-12-31' },
      { expectedInterval: 60, nextDate: '2026-12-31' }, // Capped at 60
    ];

    let attempts = 0;
    let sustainedCount = 0;

    for (const step of ladderSteps) {
      state = recordReview(state, topicId, 'sustained', baseDate);
      attempts++;
      sustainedCount++;

      const itemStats = state.items[topicId];
      expect(itemStats.attempts).toBe(attempts);
      expect(itemStats.sustainedCount).toBe(sustainedCount);
      expect(itemStats.stumbledCount).toBe(0);
      expect(itemStats.intervalDays).toBe(step.expectedInterval);
      expect(itemStats.nextReviewDate).toBe(step.nextDate);
      expect(itemStats.lastRating).toBe('sustained');
    }
  });

  it('resets interval to 1 day on stumbled rating regardless of previous interval', () => {
    let state = createInitialFundamentalsState();
    const topicId = FUNDAMENTAL_TOPICS[0].id;

    // First build up interval to 14 days
    state = recordReview(state, topicId, 'sustained', '2026-11-01'); // interval 1
    state = recordReview(state, topicId, 'sustained', '2026-11-01'); // interval 3
    state = recordReview(state, topicId, 'sustained', '2026-11-01'); // interval 7
    state = recordReview(state, topicId, 'sustained', '2026-11-01'); // interval 14
    expect(state.items[topicId].intervalDays).toBe(14);

    // Stumble on 2026-11-15
    state = recordReview(state, topicId, 'stumbled', '2026-11-15');
    const itemStats = state.items[topicId];

    expect(itemStats.attempts).toBe(5);
    expect(itemStats.sustainedCount).toBe(4);
    expect(itemStats.stumbledCount).toBe(1);
    expect(itemStats.intervalDays).toBe(1);
    expect(itemStats.nextReviewDate).toBe('2026-11-16');
    expect(itemStats.lastRating).toBe('stumbled');
  });

  it('prioritizes never seen items and stumbled due items over consolidated items in getDailyQueue', () => {
    const dummyCatalog: FundamentalTopic[] = [
      {
        id: 'topic-consolidated',
        title: 'Consolidated Topic',
        axisId: 'concurrency_io',
        axisTitle: 'Concurrency',
        question: 'Q1',
        metaphor: 'M1',
        technicalExplanation: 'T1',
        tags: ['tag1'],
        stacks: FUNDAMENTAL_TOPICS[0].stacks,
      },
      {
        id: 'topic-stumbled',
        title: 'Stumbled Topic',
        axisId: 'memory_allocation_gc',
        axisTitle: 'Memory',
        question: 'Q2',
        metaphor: 'M2',
        technicalExplanation: 'T2',
        tags: ['tag2'],
        stacks: FUNDAMENTAL_TOPICS[0].stacks,
      },
      {
        id: 'topic-never-seen',
        title: 'Never Seen Topic',
        axisId: 'error_fault_tolerance',
        axisTitle: 'Fault Tolerance',
        question: 'Q3',
        metaphor: 'M3',
        technicalExplanation: 'T3',
        tags: ['tag3'],
        stacks: FUNDAMENTAL_TOPICS[0].stacks,
      },
    ];

    let state = createInitialFundamentalsState();

    // topic-consolidated was sustained and is due on 2026-11-27
    state = {
      ...state,
      items: {
        'topic-consolidated': {
          itemId: 'topic-consolidated',
          attempts: 5,
          sustainedCount: 5,
          stumbledCount: 0,
          intervalDays: 14,
          nextReviewDate: '2026-11-27',
          lastRating: 'sustained',
        },
        'topic-stumbled': {
          itemId: 'topic-stumbled',
          attempts: 2,
          sustainedCount: 1,
          stumbledCount: 1,
          intervalDays: 1,
          nextReviewDate: '2026-11-27',
          lastRating: 'stumbled',
        },
      },
    };

    const queue = getDailyQueue(state, dummyCatalog, 3, '2026-11-27');
    const queueIds = queue.items.map((item) => item.id);

    // Never seen topic comes first (attempts === 0)
    expect(queueIds[0]).toBe('topic-never-seen');
    // Stumbled topic comes before sustained consolidated topic
    expect(queueIds[1]).toBe('topic-stumbled');
    expect(queueIds[2]).toBe('topic-consolidated');
  });

  it('manages streakDays accurately on initial day, consecutive day, and with day gaps', () => {
    let state = createInitialFundamentalsState();
    const topicId = FUNDAMENTAL_TOPICS[0].id;

    // Day 1: Initial review
    state = recordReview(state, topicId, 'sustained', '2026-11-20');
    expect(state.streakDays).toBe(1);
    expect(state.lastActiveDate).toBe('2026-11-20');

    // Day 1: Second review on same day should preserve streak
    state = recordReview(state, topicId, 'sustained', '2026-11-20');
    expect(state.streakDays).toBe(1);
    expect(state.lastActiveDate).toBe('2026-11-20');

    // Day 2: Consecutive day increment
    state = recordReview(state, topicId, 'sustained', '2026-11-21');
    expect(state.streakDays).toBe(2);
    expect(state.lastActiveDate).toBe('2026-11-21');

    // Day 3: Consecutive day increment
    state = recordReview(state, topicId, 'sustained', '2026-11-22');
    expect(state.streakDays).toBe(3);
    expect(state.lastActiveDate).toBe('2026-11-22');

    // Day 5: 2-day gap (skipped 2026-11-23 and 2026-11-24), review on 2026-11-25 -> Resets to 1
    state = recordReview(state, topicId, 'sustained', '2026-11-25');
    expect(state.streakDays).toBe(1);
    expect(state.lastActiveDate).toBe('2026-11-25');

    // Check dailyHistory tracking
    expect(state.dailyHistory['2026-11-20'].totalReviewed).toBe(2);
    expect(state.dailyHistory['2026-11-21'].totalReviewed).toBe(1);
    expect(state.dailyHistory['2026-11-22'].totalReviewed).toBe(1);
    expect(state.dailyHistory['2026-11-25'].totalReviewed).toBe(1);
  });

  it('persists and recovers state correctly via localStorage', () => {
    const initialState = createInitialFundamentalsState();
    saveFundamentalsState(initialState);

    const loaded = loadFundamentalsState();
    expect(loaded.version).toBe(FUNDAMENTALS_SCHEMA_VERSION);
    expect(loaded.totalReviews).toBe(0);
    expect(loaded.streakDays).toBe(0);

    const topicId = FUNDAMENTAL_TOPICS[0].id;
    recordReview(loaded, topicId, 'sustained', '2026-11-27');

    const loadedAfterReview = loadFundamentalsState();
    expect(loadedAfterReview.totalReviews).toBe(1);
    expect(loadedAfterReview.streakDays).toBe(1);
    expect(loadedAfterReview.items[topicId].attempts).toBe(1);

    const resetState = resetFundamentalsState();
    expect(resetState.totalReviews).toBe(0);
    expect(resetState.streakDays).toBe(0);
    expect(resetState.items).toEqual({});

    const loadedAfterReset = loadFundamentalsState();
    expect(loadedAfterReset.totalReviews).toBe(0);
    expect(loadedAfterReset.items).toEqual({});
  });

  it('handles invalid or corrupted localStorage gracefully', () => {
    localStorage.setItem(FUNDAMENTALS_STORAGE_KEY, 'corrupted_json{{{');
    const fallbackCorrupted = loadFundamentalsState();
    expect(fallbackCorrupted.version).toBe(FUNDAMENTALS_SCHEMA_VERSION);
    expect(fallbackCorrupted.totalReviews).toBe(0);

    localStorage.setItem(
      FUNDAMENTALS_STORAGE_KEY,
      JSON.stringify({ version: 999, items: null }),
    );
    const fallbackVersionMismatch = loadFundamentalsState();
    expect(fallbackVersionMismatch.version).toBe(FUNDAMENTALS_SCHEMA_VERSION);
  });

  it('formats dates consistently using getTodayDateString', () => {
    const sampleDate = new Date(2026, 10, 27); // Months are 0-indexed in JS (10 = November)
    const formatted = getTodayDateString(sampleDate);
    expect(formatted).toBe('2026-11-27');
  });
});

describe('Fundamentals AI Prompt Builder', () => {
  const sampleTopic = FUNDAMENTAL_TOPICS[0];

  it('builds full 4-stack comparative prompt when focusedStack is omitted', () => {
    const prompt = buildAIPrompt(sampleTopic);

    // Header & Titles
    expect(prompt).toContain(sampleTopic.axisTitle);
    expect(prompt).toContain(sampleTopic.title);
    expect(prompt).toContain('## Pergunta de Entrevista Técnica');
    expect(prompt).toContain(sampleTopic.question);

    // Conceptual Anchors
    expect(prompt).toContain('## Âncoras Conceituais');
    expect(prompt).toContain(sampleTopic.metaphor);
    expect(prompt).toContain(sampleTopic.technicalExplanation);

    // Stacks Section
    expect(prompt).toContain('4 Runtimes: Node, .NET, Python, Go');
    expect(prompt).toContain('### Node.js (TypeScript)');
    expect(prompt).toContain('### .NET / C#');
    expect(prompt).toContain('### Python');
    expect(prompt).toContain('### Go (Golang)');

    for (const stack of ALL_FUNDAMENTAL_STACKS) {
      const comp = sampleTopic.stacks[stack];
      expect(prompt).toContain(comp.runtimeMechanism);
      expect(prompt).toContain(comp.failureSymptom);
      expect(prompt).toContain(comp.idiomaticFix);
      expect(prompt).toContain(comp.codeSnippet);
    }

    // AI follow-up closing instructions
    expect(prompt).toContain('## Prompt para aprofundamento com IA:');
    expect(prompt).toContain('Logic Sprint');
  });

  it('builds single stack prompt when focusedStack is specified (e.g. go)', () => {
    const promptGo = buildAIPrompt(sampleTopic, 'go');

    expect(promptGo).toContain('### Go (Golang)');
    expect(promptGo).toContain(sampleTopic.stacks.go.runtimeMechanism);
    expect(promptGo).toContain(sampleTopic.stacks.go.failureSymptom);

    // Must NOT contain headers for other stacks
    expect(promptGo).not.toContain('### Node.js (TypeScript)');
    expect(promptGo).not.toContain('### .NET / C#');
    expect(promptGo).not.toContain('### Python');
  });

  it('builds single stack prompt when focusedStack is node', () => {
    const promptNode = buildAIPrompt(sampleTopic, 'node');

    expect(promptNode).toContain('### Node.js (TypeScript)');
    expect(promptNode).toContain(sampleTopic.stacks.node.runtimeMechanism);

    expect(promptNode).not.toContain('### Go (Golang)');
    expect(promptNode).not.toContain('### .NET / C#');
    expect(promptNode).not.toContain('### Python');
  });
});
