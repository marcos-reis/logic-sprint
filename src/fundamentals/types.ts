export type FundamentalStack = 'node' | 'dotnet' | 'python' | 'go';

export const ALL_FUNDAMENTAL_STACKS: readonly FundamentalStack[] = [
  'node',
  'dotnet',
  'python',
  'go',
] as const;

export interface StackMeta {
  id: FundamentalStack;
  name: string;
  shortName: string;
  runtimeLabel: string;
  badgeBg: string;
  textColor: string;
  borderColor: string;
  fileExt: string;
}

export const STACK_META: Record<FundamentalStack, StackMeta> = {
  node: {
    id: 'node',
    name: 'Node.js (TypeScript)',
    shortName: 'Node.js',
    runtimeLabel: 'Single-thread Event Loop (libuv)',
    badgeBg: 'bg-emerald-500/15',
    textColor: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    fileExt: 'ts',
  },
  dotnet: {
    id: 'dotnet',
    name: '.NET / C#',
    shortName: '.NET/C#',
    runtimeLabel: 'CLR ThreadPool & Generational GC',
    badgeBg: 'bg-purple-500/15',
    textColor: 'text-purple-400',
    borderColor: 'border-purple-500/30',
    fileExt: 'cs',
  },
  python: {
    id: 'python',
    name: 'Python',
    shortName: 'Python',
    runtimeLabel: 'asyncio + GIL (Global Interpreter Lock)',
    badgeBg: 'bg-amber-500/15',
    textColor: 'text-amber-400',
    borderColor: 'border-amber-500/30',
    fileExt: 'py',
  },
  go: {
    id: 'go',
    name: 'Go (Golang)',
    shortName: 'Go',
    runtimeLabel: 'Goroutines + M:N Scheduler & Netpoller',
    badgeBg: 'bg-cyan-500/15',
    textColor: 'text-cyan-400',
    borderColor: 'border-cyan-500/30',
    fileExt: 'go',
  },
};

export type ConceptualAxisId =
  | 'concurrency_io'
  | 'memory_allocation_gc'
  | 'error_fault_tolerance'
  | 'lifecycle_cancellation';

export interface ConceptualAxis {
  id: ConceptualAxisId;
  title: string;
  description: string;
  iconName: string;
}

export const CONCEPTUAL_AXES: readonly ConceptualAxis[] = [
  {
    id: 'concurrency_io',
    title: 'Concorrência, I/O e Bloqueio de Runtime',
    description: 'Comportamento sob I/O bloqueante, saturação de threads e concorrência',
    iconName: 'Zap',
  },
  {
    id: 'memory_allocation_gc',
    title: 'Gestão de Memória, Alocações e GC',
    description: 'Pausas de Garbage Collection, vazamentos por closures e pressão no Heap',
    iconName: 'Cpu',
  },
  {
    id: 'error_fault_tolerance',
    title: 'Tratamento de Erros e Resiliência',
    description: 'Propagação de falhas, exceções assíncronas vs panic/recover e contenção',
    iconName: 'ShieldAlert',
  },
  {
    id: 'lifecycle_cancellation',
    title: 'Ciclo de Vida, Timeouts e Cancelamento',
    description: 'Propagação de sinais de cancelamento, timeouts em cascata e graceful shutdown',
    iconName: 'Clock',
  },
] as const;

export interface StackComparison {
  stack: FundamentalStack;
  runtimeMechanism: string;
  failureSymptom: string;
  idiomaticFix: string;
  codeSnippet: string;
}

export interface FundamentalTopic {
  id: string;
  title: string;
  axisId: ConceptualAxisId;
  axisTitle: string;
  question: string;
  metaphor: string;
  technicalExplanation: string;
  stacks: Record<FundamentalStack, StackComparison>;
  tags: string[];
}

export type FundamentalRating = 'sustained' | 'stumbled';

export interface ItemReviewStats {
  itemId: string;
  attempts: number;
  sustainedCount: number;
  stumbledCount: number;
  intervalDays: number;
  lastReviewedAt?: string;
  nextReviewDate: string; // YYYY-MM-DD
  lastRating?: FundamentalRating;
}

export interface DailySessionRecord {
  date: string; // YYYY-MM-DD
  completedAt: string;
  totalReviewed: number;
  sustainedCount: number;
  stumbledCount: number;
}

export interface FundamentalsState {
  version: number;
  items: Record<string, ItemReviewStats>;
  dailyHistory: Record<string, DailySessionRecord>;
  totalReviews: number;
  streakDays: number;
  lastActiveDate?: string;
}

export interface DailyQueueInfo {
  items: FundamentalTopic[];
  totalCount: number;
  dueCount: number;
  estimatedMinutes: number;
}

export interface WarmupSessionSnapshot {
  queueItemIds: string[];
  currentIndex: number;
  completedItems: Array<{
    itemId: string;
    rating: FundamentalRating;
    timeMs: number;
  }>;
  startedAt: number;
  isFlipped: boolean;
}
