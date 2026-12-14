import React, { useState } from 'react';
import {
  Compass,
  ArrowRight,
  CheckCircle2,
  Clock,
  Target,
  RotateCcw,
  AlertTriangle,
  ChevronRight,
  Shield,
} from 'lucide-react';
import {
  TRACK_MODULES,
  loadTrackState,
  saveTrackState,
  resetTrackState,
  markModuleRead,
  recordScenarioAnswer,
  setDefenseStatus,
  getModuleStatus,
  getTrackSummary,
  createInitialModuleProgress,
  type TrackState,
  type TrackModuleId,
  type TrackOptionId,
  type DefenseStatus,
} from '../track';
import { TrackModuleDetail } from './TrackModuleDetail';

export interface TrackArenaProps {
  headerSlot?: React.ReactNode;
  onStateChange?: (state: TrackState) => void;
}

export const TrackArena: React.FC<TrackArenaProps> = ({
  headerSlot,
  onStateChange,
}) => {
  const [trackState, setTrackState] = useState<TrackState>(() => loadTrackState());
  const [activeModuleId, setActiveModuleId] = useState<TrackModuleId | null>(null);
  const [isResetConfirming, setIsResetConfirming] = useState<boolean>(false);

  // Módulos ordenados de 1 a 8
  const sortedModules = [...TRACK_MODULES].sort((a, b) => a.order - b.order);
  const summary = getTrackSummary(sortedModules, trackState);

  const handleMarkRead = (moduleId: TrackModuleId) => {
    const next = markModuleRead(trackState, moduleId);
    setTrackState(next);
    saveTrackState(next);
    onStateChange?.(next);
  };

  const handleAnswerScenario = (
    moduleId: TrackModuleId,
    scenarioId: string,
    selectedOptionId: TrackOptionId,
    correctOptionId: TrackOptionId,
  ) => {
    const next = recordScenarioAnswer(
      trackState,
      moduleId,
      scenarioId,
      selectedOptionId,
      correctOptionId,
    );
    setTrackState(next);
    saveTrackState(next);
    onStateChange?.(next);
  };

  const handleSetDefenseStatus = (moduleId: TrackModuleId, status: DefenseStatus) => {
    const next = setDefenseStatus(trackState, moduleId, status);
    setTrackState(next);
    saveTrackState(next);
    onStateChange?.(next);
  };

  const handleReset = () => {
    const fresh = resetTrackState();
    setTrackState(fresh);
    onStateChange?.(fresh);
    setIsResetConfirming(false);
  };

  // Se algum módulo estiver selecionado, exibe a tela detalhada do módulo
  if (activeModuleId !== null) {
    const activeModule = sortedModules.find((m) => m.id === activeModuleId);
    if (activeModule) {
      const activeIndex = sortedModules.findIndex((m) => m.id === activeModuleId);
      const hasNextModule = activeIndex < sortedModules.length - 1;
      const nextModule = hasNextModule ? sortedModules[activeIndex + 1] : null;

      const modProgress =
        trackState.modules[activeModule.id] ?? createInitialModuleProgress();
      const modStatus = getModuleStatus(activeModule, trackState);

      return (
        <TrackModuleDetail
          module={activeModule}
          progress={modProgress}
          status={modStatus}
          onBack={() => setActiveModuleId(null)}
          onMarkRead={() => handleMarkRead(activeModule.id)}
          onAnswerScenario={(scenarioId, selectedOptionId, correctOptionId) =>
            handleAnswerScenario(
              activeModule.id,
              scenarioId,
              selectedOptionId,
              correctOptionId,
            )
          }
          onSetDefenseStatus={(status) => handleSetDefenseStatus(activeModule.id, status)}
          hasNextModule={hasNextModule}
          onNextModule={
            nextModule ? () => setActiveModuleId(nextModule.id) : undefined
          }
        />
      );
    }
  }

  // Home da Trilha quando activeModuleId === null
  const progressPercent = Math.round(
    (summary.completedModules / summary.totalModules) * 100,
  );

  const recommendedModule =
    sortedModules.find((m) => m.id === summary.nextRecommendedModuleId) ||
    sortedModules[0];

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        {/* Slot do Header da App (ex: Tabs do Topo / Navegação Geral) */}
        {headerSlot}

        {/* Cabeçalho da Trilha */}
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <Compass className="w-4 h-4" />
            <span>Trilha Arquitetura Sênior</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Design & Produção Real
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            8 módulos fechados com Stop Condition, trade-offs e defesa em 90s.
          </p>
        </div>

        {/* Card de Resumo & Progresso */}
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4 shadow-lg shadow-zinc-950/50">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300">Progresso Geral</span>
              <span className="font-mono font-bold text-cyan-400">
                {progressPercent}%
              </span>
            </div>

            {/* Barra de progresso visual */}
            <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Mini-métricas */}
          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-zinc-800/80 text-center">
            <div className="p-2 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 space-y-0.5">
              <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                Módulos
              </div>
              <div className="font-mono text-xs font-bold text-zinc-200">
                {summary.completedModules}/{summary.totalModules}
              </div>
            </div>

            <div className="p-2 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 space-y-0.5">
              <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                Cenários
              </div>
              <div className="font-mono text-xs font-bold text-zinc-200">
                {summary.masteredScenarios}/{summary.totalScenarios}
              </div>
            </div>

            <div className="p-2 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 space-y-0.5">
              <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                Defesas 90s
              </div>
              <div className="font-mono text-xs font-bold text-zinc-200">
                {summary.masteredDefenses}/{summary.totalModules}
              </div>
            </div>
          </div>

          {/* Botão Primário em Destaque */}
          {recommendedModule && (
            <button
              type="button"
              onClick={() => setActiveModuleId(recommendedModule.id)}
              className="w-full py-3 px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.99] text-zinc-950 font-bold text-xs tracking-wide transition-all flex items-center justify-between shadow-lg shadow-cyan-950/40"
            >
              <span>
                Continuar: Módulo {String(recommendedModule.order).padStart(2, '0')} —{' '}
                {recommendedModule.shortTitle}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>

        {/* Lista dos 8 Módulos */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Módulos da Trilha ({sortedModules.length})
            </span>
            <span className="text-zinc-500 text-[11px]">Toque para abrir</span>
          </div>

          <div className="space-y-2.5">
            {sortedModules.map((mod) => {
              const modStatus = getModuleStatus(mod, trackState);
              const modProgress =
                trackState.modules[mod.id] ?? createInitialModuleProgress();

              const masteredScenariosCount = mod.scenarios.filter(
                (s) => modProgress.scenarios[s.id]?.correctEver,
              ).length;

              return (
                <div
                  key={mod.id}
                  onClick={() => setActiveModuleId(mod.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.99] space-y-2.5 ${
                    modStatus === 'completed'
                      ? 'border-emerald-500/40 bg-zinc-900/80 hover:border-emerald-500/60'
                      : modStatus === 'in_progress'
                      ? 'border-amber-500/40 bg-zinc-900/80 hover:border-amber-500/60'
                      : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                  }`}
                >
                  {/* Topo do card */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-400">
                        {String(mod.order).padStart(2, '0')}
                      </span>
                      <h3 className="text-xs font-bold text-zinc-100 leading-snug">
                        {mod.title}
                      </h3>
                    </div>

                    {/* Badge de status */}
                    <div className="shrink-0">
                      {modStatus === 'completed' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Concluído
                        </span>
                      )}
                      {modStatus === 'in_progress' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/80 border border-amber-500/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          Em progresso
                        </span>
                      )}
                      {modStatus === 'not_started' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                          Não iniciado
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subtítulo */}
                  <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-2">
                    {mod.subtitle}
                  </p>

                  {/* Rodapé do card: métricas */}
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-850">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-500" />
                        <span>~{mod.estimatedMinutes} min</span>
                      </span>

                      <span className="flex items-center gap-1">
                        <Target className="w-3 h-3 text-zinc-500" />
                        <span>{masteredScenariosCount}/3 cenários</span>
                      </span>

                      {modProgress.defenseStatus === 'mastered' && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <Shield className="w-3 h-3" />
                          <span>Defesa OK</span>
                        </span>
                      )}
                    </div>

                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rodapé: Reset seguro de progresso */}
        <div className="pt-4 pb-8 text-center">
          {!isResetConfirming ? (
            <button
              type="button"
              onClick={() => setIsResetConfirming(true)}
              className="text-[11px] text-zinc-500 hover:text-rose-400 underline decoration-zinc-700 hover:decoration-rose-400 transition-colors"
            >
              Zerar progresso da Trilha
            </button>
          ) : (
            <div className="p-4 rounded-2xl border border-rose-900/60 bg-rose-950/30 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-rose-300">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>Tem certeza? Isso zerará o progresso dos 8 módulos.</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="py-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-zinc-100 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Confirmar reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsResetConfirming(false)}
                  className="py-1.5 px-3 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
