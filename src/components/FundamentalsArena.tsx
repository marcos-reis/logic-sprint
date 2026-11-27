import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Layers,
  Sparkles,
  BookOpen,
  Clock,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronRight,
  BarChart3,
  Flame,
  Zap,
  Cpu,
  ShieldAlert,
} from 'lucide-react';
import {
  CONCEPTUAL_AXES,
  type ConceptualAxisId,
  type FundamentalRating,
  type FundamentalStack,
  type FundamentalsState,
  type FundamentalTopic,
  type WarmupSessionSnapshot,
} from '../fundamentals/types';
import { FUNDAMENTAL_TOPICS } from '../fundamentals/catalog';
import {
  loadFundamentalsState,
  resetFundamentalsState,
  recordReview,
  getDailyQueue,
  getPendingCountToday,
} from '../fundamentals/scheduler';
import { FundamentalsWarmupView } from './FundamentalsWarmupView';
import { FundamentalsExplorerView } from './FundamentalsExplorerView';
import { FundamentalsStatsView } from './FundamentalsStatsView';

export interface FundamentalsArenaProps {
  headerSlot?: React.ReactNode;
  onStateChange?: (state: FundamentalsState) => void;
}

export type FundamentalsViewScreen =
  | 'home'
  | 'warmup'
  | 'explore'
  | 'summary'
  | 'stats';

interface SummaryItemResult {
  topic: FundamentalTopic;
  rating: FundamentalRating;
  timeMs: number;
}

interface SummarySessionResult {
  totalReviewed: number;
  sustainedCount: number;
  stumbledCount: number;
  avgTimeMs: number;
  items: SummaryItemResult[];
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function getAxisIcon(axisId: ConceptualAxisId) {
  switch (axisId) {
    case 'concurrency_io':
      return <Zap className="w-5 h-5 text-amber-400" />;
    case 'memory_allocation_gc':
      return <Cpu className="w-5 h-5 text-cyan-400" />;
    case 'error_fault_tolerance':
      return <ShieldAlert className="w-5 h-5 text-rose-400" />;
    case 'lifecycle_cancellation':
      return <Clock className="w-5 h-5 text-purple-400" />;
    default:
      return <Layers className="w-5 h-5 text-cyan-400" />;
  }
}

export const FundamentalsArena: React.FC<FundamentalsArenaProps> = ({
  headerSlot,
  onStateChange,
}) => {
  const [screen, setScreen] = useState<FundamentalsViewScreen>('home');
  const [state, setState] = useState<FundamentalsState>(() =>
    loadFundamentalsState(),
  );

  // Warmup session state
  const [warmupSnapshot, setWarmupSnapshot] =
    useState<WarmupSessionSnapshot | null>(null);
  const [exploreTarget, setExploreTarget] = useState<
    { topicId?: string; stack?: FundamentalStack } | undefined
  >(undefined);
  const [summaryResults, setSummaryResults] =
    useState<SummarySessionResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const cardStartRef = useRef<number>(Date.now());

  // Timer: runs only when in warmup screen and card is not yet flipped
  useEffect(() => {
    if (screen !== 'warmup' || !warmupSnapshot || warmupSnapshot.isFlipped) {
      return;
    }

    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - cardStartRef.current);
    }, 200);

    return () => window.clearInterval(interval);
  }, [screen, warmupSnapshot?.isFlipped, warmupSnapshot?.currentIndex]);

  // Start daily warmup session
  const handleStartWarmup = useCallback(() => {
    const dailyQueue = getDailyQueue(state, FUNDAMENTAL_TOPICS, 5);
    if (dailyQueue.items.length === 0) return;

    setWarmupSnapshot({
      queueItemIds: dailyQueue.items.map((i) => i.id),
      currentIndex: 0,
      completedItems: [],
      startedAt: Date.now(),
      isFlipped: false,
    });
    cardStartRef.current = Date.now();
    setElapsedMs(0);
    setScreen('warmup');
  }, [state]);

  // Flip card
  const handleFlipCard = useCallback(() => {
    setWarmupSnapshot((prev) => (prev ? { ...prev, isFlipped: true } : null));
  }, []);

  // Jump to explorer from warmup card chip
  const handleExploreStack = useCallback(
    (topicId: string, stack: FundamentalStack) => {
      setExploreTarget({ topicId, stack });
      setScreen('explore');
    },
    [],
  );

  // Rate answer and proceed to next card or summary
  const handleRateCard = useCallback(
    (rating: FundamentalRating) => {
      if (!warmupSnapshot) return;

      const currentTopicId =
        warmupSnapshot.queueItemIds[warmupSnapshot.currentIndex];
      const activeTopic = FUNDAMENTAL_TOPICS.find(
        (t) => t.id === currentTopicId,
      );
      if (!activeTopic) return;

      // Update spaced repetition state
      const nextState = recordReview(state, activeTopic.id, rating);
      setState(nextState);
      onStateChange?.(nextState);

      const completedEntry = {
        itemId: activeTopic.id,
        rating,
        timeMs: elapsedMs,
      };
      const updatedCompleted = [
        ...warmupSnapshot.completedItems,
        completedEntry,
      ];

      // Check if there are more items in queue
      if (
        warmupSnapshot.currentIndex + 1 <
        warmupSnapshot.queueItemIds.length
      ) {
        const nextIdx = warmupSnapshot.currentIndex + 1;
        setWarmupSnapshot({
          ...warmupSnapshot,
          currentIndex: nextIdx,
          isFlipped: false,
          completedItems: updatedCompleted,
        });
        cardStartRef.current = Date.now();
        setElapsedMs(0);
      } else {
        // Queue finished -> compute summary
        const totalReviewed = updatedCompleted.length;
        const sustainedCount = updatedCompleted.filter(
          (i) => i.rating === 'sustained',
        ).length;
        const stumbledCount = updatedCompleted.filter(
          (i) => i.rating === 'stumbled',
        ).length;
        const avgTimeMs =
          totalReviewed > 0
            ? updatedCompleted.reduce((acc, i) => acc + i.timeMs, 0) /
              totalReviewed
            : 0;

        const itemsWithDetails: SummaryItemResult[] = updatedCompleted.map(
          (ci) => ({
            topic:
              FUNDAMENTAL_TOPICS.find((t) => t.id === ci.itemId) || activeTopic,
            rating: ci.rating,
            timeMs: ci.timeMs,
          }),
        );

        setSummaryResults({
          totalReviewed,
          sustainedCount,
          stumbledCount,
          avgTimeMs,
          items: itemsWithDetails,
        });
        setWarmupSnapshot(null);
        setScreen('summary');
      }
    },
    [warmupSnapshot, state, elapsedMs, onStateChange],
  );

  const handleResetProgress = useCallback(() => {
    const fresh = resetFundamentalsState();
    setState(fresh);
    onStateChange?.(fresh);
  }, [onStateChange]);

  // Derived info for Home
  const dailyQueue = getDailyQueue(state, FUNDAMENTAL_TOPICS, 5);
  const pendingCount = getPendingCountToday(state, FUNDAMENTAL_TOPICS);

  // 1. STATS SCREEN
  if (screen === 'stats') {
    return (
      <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
        <FundamentalsStatsView
          state={state}
          topics={FUNDAMENTAL_TOPICS}
          onExploreTopic={(topicId) => {
            setExploreTarget({ topicId, stack: 'node' });
            setScreen('explore');
          }}
          onReset={handleResetProgress}
          onBack={() => setScreen('home')}
        />
      </div>
    );
  }

  // 2. EXPLORER SCREEN
  if (screen === 'explore') {
    return (
      <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
        <FundamentalsExplorerView
          topics={FUNDAMENTAL_TOPICS}
          initialTopicId={exploreTarget?.topicId}
          initialStack={exploreTarget?.stack}
          hasActiveWarmupSession={warmupSnapshot !== null}
          onReturnToWarmup={() => setScreen('warmup')}
          onBackHome={() => {
            setWarmupSnapshot(null);
            setScreen('home');
          }}
        />
      </div>
    );
  }

  // 3. WARMUP SCREEN
  if (screen === 'warmup' && warmupSnapshot) {
    const currentTopicId =
      warmupSnapshot.queueItemIds[warmupSnapshot.currentIndex];
    const currentTopic = FUNDAMENTAL_TOPICS.find(
      (t) => t.id === currentTopicId,
    );

    if (currentTopic) {
      return (
        <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
          <FundamentalsWarmupView
            topic={currentTopic}
            currentIndex={warmupSnapshot.currentIndex}
            totalCount={warmupSnapshot.queueItemIds.length}
            isFlipped={warmupSnapshot.isFlipped}
            elapsedMs={elapsedMs}
            onFlip={handleFlipCard}
            onRate={handleRateCard}
            onExploreStack={handleExploreStack}
            onExit={() => {
              setWarmupSnapshot(null);
              setScreen('home');
            }}
          />
        </div>
      );
    }
  }

  // 4. SUMMARY SCREEN
  if (screen === 'summary' && summaryResults) {
    const { totalReviewed, sustainedCount, stumbledCount, avgTimeMs, items } =
      summaryResults;

    return (
      <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-6">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
              <Sparkles className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Aquecimento Diário Concluído
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {sustainedCount} / {totalReviewed}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Sustentados com precisão verbal
              </p>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-left">
                <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Tempo Médio
                </div>
                <div className="text-lg font-bold font-mono text-zinc-100 mt-0.5">
                  {formatSeconds(avgTimeMs)}
                </div>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-left">
                <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Tropeços / Raso
                </div>
                <div className="text-lg font-bold font-mono text-rose-400 mt-0.5">
                  {stumbledCount}
                </div>
              </div>
            </div>

            {/* List of reviewed topics */}
            <div className="space-y-1.5 pt-2 text-left">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Cards Revisados
              </span>
              <div className="space-y-1.5">
                {items.map((res, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      {res.rating === 'sustained' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <span className="truncate text-zinc-200 font-medium">
                        {res.topic.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                      {formatSeconds(res.timeMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleStartWarmup}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 px-5 py-4 text-base font-semibold text-zinc-950 transition active:scale-[0.99] cursor-pointer shadow-lg shadow-cyan-950/40"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Praticar Mais 5 Itens</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('home')}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 px-4 py-3 text-xs sm:text-sm font-medium text-zinc-300 transition text-center cursor-pointer"
              >
                Voltar ao Início
              </button>
              <button
                type="button"
                onClick={() => {
                  setExploreTarget(undefined);
                  setScreen('explore');
                }}
                className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-4 py-3 text-xs sm:text-sm font-medium text-cyan-300 transition text-center cursor-pointer"
              >
                Explorar Base Poliglota
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. HOME SCREEN
  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
      <div className="mx-auto max-w-xl space-y-6">
        {/* Optional Header Slot (Tab Switcher) */}
        {headerSlot && <div className="w-full">{headerSlot}</div>}

        {/* Home Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-cyan-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Fundamentos Transversais
              </h1>
              <p className="text-xs text-zinc-400">
                Node.js · .NET/C# · Python · Go
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setScreen('stats')}
            className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 cursor-pointer"
          >
            <BarChart3 className="h-4 w-4 text-cyan-400" />
            <span>
              {state.totalReviews > 0
                ? `${state.totalReviews} revisões`
                : 'Progresso'}
            </span>
          </button>
        </header>

        {/* Hero Card: Daily Warmup Queue */}
        <section className="space-y-3">
          <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/15 via-zinc-900 to-zinc-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                <Sparkles className="h-3 w-3" />
                Aquecimento Diário (Spaced Repetition)
              </div>

              {state.streakDays > 0 && (
                <div className="flex items-center gap-1 text-xs font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2.5 py-0.5 rounded-full">
                  <Flame className="w-3.5 h-3.5 fill-orange-400" />
                  <span>{state.streakDays}d streak</span>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold text-white">
                Fila Diária de Aquecimento
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 mt-1 leading-relaxed">
                {pendingCount > 0
                  ? `Você tem ${pendingCount} tópico(s) pendente(s) para revisão em voz alta hoje.`
                  : 'Fila de hoje concluída! Pratique cards adicionais para reforçar a memória.'}
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-zinc-400 pt-1 border-t border-zinc-800/80">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>~{dailyQueue.estimatedMinutes} min</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>{dailyQueue.totalCount} cards nesta rodada</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartWarmup}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-5 py-3.5 text-sm sm:text-base transition active:scale-[0.99] cursor-pointer shadow-lg shadow-cyan-950/40"
            >
              <span>
                {pendingCount > 0
                  ? `Iniciar Aquecimento (${dailyQueue.totalCount} itens)`
                  : `Praticar Fila Extra (${dailyQueue.totalCount} itens)`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Section: Base de Fundamentos Transversais (Camada 2) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Base de Fundamentos Transversais
              </h2>
              <p className="text-xs text-zinc-500">
                Comparativo arquitetural linha a linha nas 4 linguagens
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setExploreTarget(undefined);
                setScreen('explore');
              }}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Ver Todos ({FUNDAMENTAL_TOPICS.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Axis Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CONCEPTUAL_AXES.map((axis) => {
              const count = FUNDAMENTAL_TOPICS.filter(
                (t) => t.axisId === axis.id,
              ).length;
              const firstTopic = FUNDAMENTAL_TOPICS.find(
                (t) => t.axisId === axis.id,
              );

              return (
                <button
                  key={axis.id}
                  type="button"
                  onClick={() => {
                    setExploreTarget({
                      topicId: firstTopic?.id,
                      stack: 'node',
                    });
                    setScreen('explore');
                  }}
                  className="flex flex-col justify-between gap-3 p-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-850/80 hover:border-zinc-700 transition text-left cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 group-hover:border-zinc-700 transition">
                      {getAxisIcon(axis.id)}
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                      {count} tópicos
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-zinc-100 group-hover:text-cyan-300 transition">
                      {axis.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                      {axis.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Open Full Explorer Button */}
          <button
            type="button"
            onClick={() => {
              setExploreTarget(undefined);
              setScreen('explore');
            }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-zinc-300 font-semibold px-4 py-3.5 text-xs sm:text-sm transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Explorar Base Completa de Fundamentos Poliglotas</span>
          </button>
        </section>
      </div>
    </div>
  );
};
