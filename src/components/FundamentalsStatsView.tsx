import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Flame,
  Target,
  RotateCcw,
  Award,
  Calendar,
  Layers,
  ChevronRight,
} from 'lucide-react';
import type { FundamentalsState, FundamentalTopic } from '../fundamentals/types';
import { getTodayDateString } from '../fundamentals/scheduler';

export interface FundamentalsStatsViewProps {
  state: FundamentalsState;
  topics: readonly FundamentalTopic[];
  onExploreTopic: (topicId: string) => void;
  onReset: () => void;
  onBack: () => void;
}

export const FundamentalsStatsView: React.FC<FundamentalsStatsViewProps> = ({
  state,
  topics,
  onExploreTopic,
  onReset,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const today = getTodayDateString();

  // Aggregate stats across all items
  const itemStatsList = Object.values(state.items || {});
  const totalAttempts = itemStatsList.reduce((acc, item) => acc + (item.attempts || 0), 0);
  const totalSustained = itemStatsList.reduce(
    (acc, item) => acc + (item.sustainedCount || 0),
    0,
  );
  const totalStumbled = itemStatsList.reduce(
    (acc, item) => acc + (item.stumbledCount || 0),
    0,
  );
  const overallSustainedRate =
    totalAttempts > 0 ? Math.round((totalSustained / totalAttempts) * 100) : 0;

  const handleResetConfirm = () => {
    onReset();
    setConfirmReset(false);
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 p-4 sm:p-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all flex items-center gap-1.5 cursor-pointer"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Voltar</span>
        </button>

        <h1 className="text-lg sm:text-xl font-bold text-zinc-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-cyan-400" />
          Estatísticas · Fundamentos Transversais
        </h1>

        <div className="w-16" />
      </div>

      {/* Global Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {/* Total Reviews */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-center text-center shadow-sm">
          <Target className="w-5 h-5 text-cyan-400 mb-1" />
          <span className="text-[11px] sm:text-xs text-zinc-400 uppercase tracking-wider font-medium">
            Revisões
          </span>
          <span className="text-xl sm:text-2xl font-bold font-mono text-zinc-100 mt-0.5">
            {state.totalReviews}
          </span>
          <span className="text-[10px] text-zinc-400">
            {totalAttempts} respostas
          </span>
        </div>

        {/* Global Sustained Rate */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-center text-center shadow-sm">
          <Award className="w-5 h-5 text-emerald-400 mb-1" />
          <span className="text-[11px] sm:text-xs text-zinc-400 uppercase tracking-wider font-medium">
            Sustentei Bem
          </span>
          <span
            className={`text-xl sm:text-2xl font-bold font-mono mt-0.5 ${
              totalAttempts === 0
                ? 'text-zinc-500'
                : overallSustainedRate >= 80
                  ? 'text-emerald-400'
                  : overallSustainedRate >= 60
                    ? 'text-cyan-400'
                    : 'text-amber-400'
            }`}
          >
            {totalAttempts > 0 ? `${overallSustainedRate}%` : '--'}
          </span>
          <span className="text-[10px] text-zinc-400">
            {totalSustained} acertos / {totalStumbled} tropeços
          </span>
        </div>

        {/* Streak */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-center text-center shadow-sm">
          <Flame className="w-5 h-5 text-orange-400 mb-1" />
          <span className="text-[11px] sm:text-xs text-zinc-400 uppercase tracking-wider font-medium">
            Streak
          </span>
          <span className="text-xl sm:text-2xl font-bold font-mono text-orange-400 mt-0.5">
            {state.streakDays}
          </span>
          <span className="text-[10px] text-zinc-400">
            {state.streakDays === 1 ? 'dia consecutivo' : 'dias consecutivos'}
          </span>
        </div>
      </div>

      {/* Topics Breakdown List */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-zinc-100">
              Desempenho por Tópico ({topics.length})
            </h2>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {topics.map((topic) => {
            const stats = state.items[topic.id];
            const attempts = stats?.attempts || 0;
            const sustained = stats?.sustainedCount || 0;
            const stumbled = stats?.stumbledCount || 0;
            const intervalDays = stats?.intervalDays || 0;
            const nextReviewDate = stats?.nextReviewDate || today;
            const isDueToday = !stats || attempts === 0 || nextReviewDate <= today;

            const accuracy =
              attempts > 0 ? Math.round((sustained / attempts) * 100) : 0;

            return (
              <div
                key={topic.id}
                className="bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700/80 rounded-2xl p-4 transition-all duration-150 flex flex-col gap-3 shadow-sm"
              >
                {/* Topic Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-semibold text-cyan-400 truncate">
                      {topic.axisTitle}
                    </span>
                    <span className="font-semibold text-zinc-100 text-sm sm:text-base leading-snug mt-0.5">
                      {topic.title}
                    </span>
                  </div>

                  {/* Due Status Badge */}
                  <div className="shrink-0">
                    {attempts === 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                        Novo
                      </span>
                    ) : isDueToday ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400">
                        Revisar hoje
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                        Em dia ({intervalDays}d)
                      </span>
                    )}
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 py-1 text-center bg-zinc-950/40 rounded-xl border border-zinc-850 p-2">
                  {/* Accuracy */}
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                      Taxa de Sucesso
                    </span>
                    <span
                      className={`text-sm font-bold font-mono ${
                        attempts === 0
                          ? 'text-zinc-500'
                          : accuracy >= 80
                            ? 'text-emerald-400'
                            : accuracy >= 60
                              ? 'text-cyan-400'
                              : 'text-amber-400'
                      }`}
                    >
                      {attempts > 0 ? `${accuracy}%` : '--'}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {attempts > 0 ? `${sustained} ok · ${stumbled} tropeços` : '0 respostas'}
                    </span>
                  </div>

                  {/* Interval Ladder */}
                  <div className="flex flex-col items-center justify-center border-x border-zinc-800/60">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5 text-zinc-400" />
                      Intervalo
                    </span>
                    <span className="text-sm font-bold font-mono text-zinc-200">
                      {intervalDays > 0 ? `${intervalDays}d` : '--'}
                    </span>
                    <span className="text-[10px] text-zinc-400">espaçamento</span>
                  </div>

                  {/* Next Date */}
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-0.5">
                      <Calendar className="w-2.5 h-2.5 text-zinc-400" />
                      Próxima
                    </span>
                    <span className="text-xs font-bold font-mono text-zinc-300">
                      {attempts > 0 ? nextReviewDate : 'Pendente'}
                    </span>
                    <span className="text-[10px] text-zinc-400">revisão</span>
                  </div>
                </div>

                {/* Explore Topic CTA */}
                <button
                  type="button"
                  onClick={() => onExploreTopic(topic.id)}
                  className="w-full py-2 px-3 rounded-xl bg-zinc-800/80 hover:bg-cyan-500/10 hover:border-cyan-500/40 border border-zinc-700/60 text-zinc-200 hover:text-cyan-300 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all duration-100 active:scale-98 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Ver na Base Poliglota (4 stacks)</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Danger Zone: Reset Progress with Two-Step Confirmation */}
      <div className="mt-4 pt-6 border-t border-zinc-800 flex flex-col items-center justify-center gap-3">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2.5 rounded-xl bg-zinc-900/60 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-500/30 text-xs sm:text-sm font-medium flex items-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Zerar progresso de Fundamentos</span>
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2.5 bg-red-950/20 border border-red-500/30 rounded-2xl p-4 w-full max-w-sm text-center">
            <span className="text-xs text-red-300 font-medium">
              Tem certeza? Todo o histórico de revisões espaçadas, streaks e intervalos de Fundamentos serão resetados.
            </span>
            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                className="flex-1 py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-950/50 transition-all cursor-pointer"
              >
                Confirmar reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
