import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Play,
  Pause,
  Clock,
  Sparkles,
  Flame,
  Layers,
  Eye,
  EyeOff,
  Trophy,
  ShieldCheck,
  Target,
  Compass,
} from 'lucide-react';
import type {
  TrackModule,
  ModuleProgress,
  ModuleCompletionStatus,
  TrackOptionId,
  DefenseStatus,
} from '../track/types';

export interface TrackModuleDetailProps {
  module: TrackModule;
  progress: ModuleProgress;
  status: ModuleCompletionStatus;
  onBack: () => void;
  onMarkRead: () => void;
  onAnswerScenario: (
    scenarioId: string,
    selectedOptionId: TrackOptionId,
    correctOptionId: TrackOptionId,
  ) => void;
  onSetDefenseStatus: (status: DefenseStatus) => void;
  onNextModule?: () => void;
  hasNextModule: boolean;
}

type ModuleTab = 'map' | 'limit' | 'decision' | 'defense';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TrackModuleDetail: React.FC<TrackModuleDetailProps> = ({
  module,
  progress,
  status,
  onBack,
  onMarkRead,
  onAnswerScenario,
  onSetDefenseStatus,
  onNextModule,
  hasNextModule,
}) => {
  const [activeTab, setActiveTab] = useState<ModuleTab>('map');
  const [activeScenarioIndex, setActiveScenarioIndex] = useState<number>(0);

  // Seleção local para permitir retentativa e feedback imediato
  const currentScenario = module.scenarios[activeScenarioIndex];
  const currentScenarioProgress = progress.scenarios[currentScenario.id];
  const [localSelectedOption, setLocalSelectedOption] = useState<TrackOptionId | null>(
    () => currentScenarioProgress?.lastOptionId ?? null,
  );

  // Timer de 90s para a Defesa
  const [timerSeconds, setTimerSeconds] = useState<number>(90);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [anchorsRevealed, setAnchorsRevealed] = useState<boolean>(false);

  // Quando trocar de módulo, reseta estados locais
  useEffect(() => {
    setActiveTab('map');
    setActiveScenarioIndex(0);
    setLocalSelectedOption(module.scenarios[0] ? progress.scenarios[module.scenarios[0].id]?.lastOptionId ?? null : null);
    setTimerSeconds(90);
    setIsTimerRunning(false);
    setAnchorsRevealed(false);
  }, [module.id]);

  // Sincroniza localSelected ao trocar de cenário
  useEffect(() => {
    if (currentScenario) {
      setLocalSelectedOption(progress.scenarios[currentScenario.id]?.lastOptionId ?? null);
    }
  }, [activeScenarioIndex, currentScenario, progress.scenarios]);

  // Intervalo do timer regressivo
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isTimerRunning]);

  const handleSelectOption = (optionId: TrackOptionId) => {
    setLocalSelectedOption(optionId);
    onAnswerScenario(currentScenario.id, optionId, currentScenario.correctOptionId);
  };

  const handleRetryScenario = () => {
    setLocalSelectedOption(null);
  };

  const handleNextScenario = () => {
    if (activeScenarioIndex < module.scenarios.length - 1) {
      setActiveScenarioIndex((prev) => prev + 1);
    }
  };

  const handleGoToDefense = () => {
    setActiveTab('defense');
  };

  const answeredOption = localSelectedOption;
  const isAnswered = answeredOption !== null;
  const isCorrect = isAnswered && answeredOption === currentScenario.correctOptionId;

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        {/* Top bar de navegação */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors p-1.5 -ml-1.5 rounded-lg active:bg-zinc-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar à Trilha</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 font-mono">
              ~{module.estimatedMinutes} min
            </span>
            {status === 'completed' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                Concluído
              </span>
            )}
            {status === 'in_progress' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/80 border border-amber-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                Em progresso
              </span>
            )}
            {status === 'not_started' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
                Não iniciado
              </span>
            )}
          </div>
        </div>

        {/* Título do Módulo */}
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-cyan-400 font-mono">
            <span>Módulo {String(module.order).padStart(2, '0')}</span>
            <span className="text-zinc-600">•</span>
            <span>{module.shortTitle}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            {module.title}
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {module.subtitle}
          </p>
        </div>

        {/* 4 Tabs Compactas (1. Mapa, 2. Limite, 3. Decisão, 4. Defesa) */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-900/90 rounded-2xl border border-zinc-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`py-2 px-1 text-center font-medium rounded-xl transition-all ${
              activeTab === 'map'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            1. Mapa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('limit')}
            className={`py-2 px-1 text-center font-medium rounded-xl transition-all ${
              activeTab === 'limit'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            2. Limite
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('decision')}
            className={`py-2 px-1 text-center font-medium rounded-xl transition-all ${
              activeTab === 'decision'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            3. Decisão
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('defense')}
            className={`py-2 px-1 text-center font-medium rounded-xl transition-all ${
              activeTab === 'defense'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            4. Defesa
          </button>
        </div>

        {/* ======================================================== */}
        {/* PASSO 1: MAPA MENTAL & DOR REAL                         */}
        {/* ======================================================== */}
        {activeTab === 'map' && (
          <div className="space-y-4">
            {/* Bloco Mapa Mental */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <Compass className="w-4 h-4" />
                <span>Mapa Mental da Decisão</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 font-mono text-[11px] leading-relaxed text-zinc-300 whitespace-pre-line overflow-x-auto">
                {module.mentalMap}
              </div>
            </div>

            {/* Dor Real em Produção */}
            <div className="rounded-3xl border border-rose-900/40 bg-rose-950/20 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
                <Flame className="w-4 h-4" />
                <span>Dor Real em Produção</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {module.productionPain}
              </p>
            </div>

            {/* Na Era da IA */}
            <div className="rounded-3xl border border-cyan-900/40 bg-cyan-950/20 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <Sparkles className="w-4 h-4" />
                <span>Na Era da IA (O que o Copilot não resolve)</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {module.aiEraShift}
              </p>
            </div>

            {/* Ação */}
            <button
              type="button"
              onClick={() => {
                onMarkRead();
                setActiveTab('limit');
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.99] text-zinc-950 font-semibold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/40"
            >
              <span>Marcar leitura & ir para Stop Condition</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* PASSO 2: CONDIÇÃO DE PARADA (STOP CONDITION)             */}
        {/* ======================================================== */}
        {activeTab === 'limit' && (
          <div className="space-y-4">
            <div className="text-xs text-zinc-400 leading-relaxed">
              O sênior se define pelo limite: saber exatamente o que dominar para produzir valor seguro, sem cair nas armadilhas de complexidade prematura.
            </div>

            {/* Basta Dominar (Verde) */}
            <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Basta Dominar (Nível Sênior)</span>
              </div>
              <ul className="space-y-2.5">
                {module.stopCondition.mustMaster.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-emerald-100 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Armadilha de Rabbit Hole (Vermelho) */}
            <div className="rounded-3xl border border-rose-900/50 bg-rose-950/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Armadilhas de Rabbit Hole (NÃO cavar agora)</span>
              </div>
              <ul className="space-y-2.5">
                {module.stopCondition.rabbitHoleTraps.map((trap, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-rose-200 leading-relaxed">
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{trap}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Ação */}
            <button
              type="button"
              onClick={() => {
                onMarkRead();
                setActiveTab('decision');
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.99] text-zinc-950 font-semibold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/40"
            >
              <span>Praticar Cenários de Decisão</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* PASSO 3: CENÁRIOS DE DECISÃO (3 CENÁRIOS)                */}
        {/* ======================================================== */}
        {activeTab === 'decision' && (
          <div className="space-y-4">
            {/* Sub-navegação entre os 3 cenários */}
            <div className="flex items-center gap-2">
              {module.scenarios.map((scen, idx) => {
                const isMastered = progress.scenarios[scen.id]?.correctEver;
                const isActive = idx === activeScenarioIndex;
                return (
                  <button
                    key={scen.id}
                    type="button"
                    onClick={() => setActiveScenarioIndex(idx)}
                    className={`flex-1 py-2 px-2 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-zinc-800 border-cyan-400 text-zinc-100 shadow-sm'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {isMastered ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                    )}
                    <span>Cenário {idx + 1}</span>
                  </button>
                );
              })}
            </div>

            {/* Card do Cenário Ativo */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                  <Target className="w-3.5 h-3.5" />
                  <span>Incidente / Trade-off Real</span>
                </div>
                <h3 className="text-sm font-bold text-zinc-100">
                  {currentScenario.title}
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed pt-1">
                  {currentScenario.context}
                </p>
              </div>

              {/* Opções A, B, C */}
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Qual é a sua decisão de engenharia?
                </div>

                <div className="space-y-2">
                  {currentScenario.options.map((option) => {
                    const isOptionSelected = answeredOption === option.id;
                    const isOptionCorrect = option.id === currentScenario.correctOptionId;

                    let optionStyle =
                      'border-zinc-800 bg-zinc-900/90 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-850';

                    if (isAnswered) {
                      if (isOptionCorrect) {
                        optionStyle =
                          'border-emerald-500/70 bg-emerald-950/40 text-emerald-100 shadow-sm shadow-emerald-950/50';
                      } else if (isOptionSelected) {
                        optionStyle =
                          'border-rose-500/70 bg-rose-950/40 text-rose-100 shadow-sm shadow-rose-950/50';
                      } else {
                        optionStyle = 'border-zinc-800/60 bg-zinc-900/40 text-zinc-500';
                      }
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(option.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 active:scale-[0.99] disabled:cursor-default ${optionStyle}`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-mono text-xs font-bold shrink-0 mt-0.5 ${
                            isAnswered && isOptionCorrect
                              ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                              : isAnswered && isOptionSelected
                              ? 'bg-rose-500/30 text-rose-300 border border-rose-500/40'
                              : 'bg-zinc-800 text-zinc-300 border border-zinc-700/60'
                          }`}
                        >
                          {option.id}
                        </span>
                        <span className="text-xs leading-relaxed flex-1 pt-0.5">
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback pós-resposta */}
              {isAnswered && (
                <div className="space-y-3 pt-3 border-t border-zinc-800/80">
                  {/* Status Banner */}
                  <div
                    className={`p-3 rounded-2xl flex items-center gap-2.5 text-xs font-semibold ${
                      isCorrect
                        ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-950/60 border border-amber-500/40 text-amber-300'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span>
                      {isCorrect
                        ? 'Decisão Sênior Correta!'
                        : 'Decisão frágil / armadilha técnica.'}
                    </span>
                  </div>

                  {/* Por que a ingênua quebra */}
                  <div className="p-3.5 rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Por que a opção ingênua quebra:</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {currentScenario.whyNaiveBreaks}
                    </p>
                  </div>

                  {/* Composição Sênior */}
                  <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-900/40 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Composição Sênior:</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {currentScenario.seniorComposition}
                    </p>
                  </div>

                  {/* Ações após feedback */}
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleRetryScenario}
                      className="py-2.5 px-3 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-300 transition-colors flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Tentar novamente</span>
                    </button>

                    {activeScenarioIndex < module.scenarios.length - 1 ? (
                      <button
                        type="button"
                        onClick={handleNextScenario}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs tracking-wide transition-all flex items-center justify-center gap-1.5"
                      >
                        <span>Próximo cenário</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleGoToDefense}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs tracking-wide transition-all flex items-center justify-center gap-1.5"
                      >
                        <span>Ir para Defesa em 90s</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* PASSO 4: TREINO DE DEFESA EM 90s (GAP DE COMUNICAÇÃO)    */}
        {/* ======================================================== */}
        {activeTab === 'defense' && (
          <div className="space-y-4">
            <div className="text-xs text-zinc-400 leading-relaxed">
              O maior gap de sêniores para Staff/Lead é articular trade-offs com calma e precisão sob pressão. Treine verbalizar em até 90 segundos antes de olhar a cola.
            </div>

            {/* Pergunta de Pressão */}
            <div className="rounded-3xl border border-amber-500/40 bg-amber-950/20 p-5 space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Pergunta de Pressão (Lead / Staff / CTO)</span>
              </div>
              <p className="text-sm font-semibold text-amber-100 leading-relaxed italic">
                &ldquo;{module.defense.pressureQuestion}&rdquo;
              </p>
            </div>

            {/* Cronômetro 90s */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>Cronômetro de Defesa (90s)</span>
                </div>
                <div className="font-mono text-2xl font-bold tracking-wider text-cyan-400">
                  {formatTimer(timerSeconds)}
                </div>
              </div>

              {/* Barra de progresso do timer */}
              <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    timerSeconds <= 15 ? 'bg-rose-500' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (timerSeconds / 90) * 100))}%` }}
                />
              </div>

              {timerSeconds === 0 && (
                <div className="text-[11px] text-rose-400 font-medium text-center animate-pulse">
                  Tempo esgotado! Você conseguiu focar nas 3 âncoras essenciais?
                </div>
              )}

              {/* Controles do timer */}
              <div className="flex items-center justify-center gap-2 pt-1">
                {!isTimerRunning ? (
                  <button
                    type="button"
                    onClick={() => setIsTimerRunning(true)}
                    className="py-2 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Iniciar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsTimerRunning(false)}
                    className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pausar</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsTimerRunning(false);
                    setTimerSeconds(90);
                  }}
                  className="py-2 px-3 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resetar</span>
                </button>
              </div>
            </div>

            {/* Revelar as 3 Âncoras da Resposta */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
              <button
                type="button"
                onClick={() => setAnchorsRevealed((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  <span>As 3 Âncoras da Resposta Sênior</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                  {anchorsRevealed ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Ocultar</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Revelar cola</span>
                    </>
                  )}
                </div>
              </button>

              {anchorsRevealed ? (
                <div className="space-y-3 pt-2 border-t border-zinc-800/80 animate-in fade-in duration-200">
                  {/* Âncora 1 */}
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 space-y-1">
                    <div className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">
                      Âncora 1 • Contexto & Dor
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {module.defense.anchors.contextPain}
                    </p>
                  </div>

                  {/* Âncora 2 */}
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 space-y-1">
                    <div className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">
                      Âncora 2 • Decisão & Trade-off
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {module.defense.anchors.decisionTradeoff}
                    </p>
                  </div>

                  {/* Âncora 3 */}
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 space-y-1">
                    <div className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">
                      Âncora 3 • Mitigação & Operação
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {module.defense.anchors.mitigationOps}
                    </p>
                  </div>

                  {/* Armadilha a evitar */}
                  <div className="p-3.5 rounded-2xl bg-rose-950/25 border border-rose-900/40 space-y-1">
                    <div className="text-[11px] font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Armadilha a evitar na resposta:</span>
                    </div>
                    <p className="text-xs text-rose-200 leading-relaxed">
                      {module.defense.pitfallToAvoid}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 italic">
                  Tente defender em voz alta por 90s antes de revelar as âncoras para fortalecer sua retenção e articulação verbal.
                </p>
              )}
            </div>

            {/* Avaliação da Defesa */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
              <div className="text-xs font-semibold text-zinc-300">
                Como foi seu desempenho na defesa?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSetDefenseStatus('review')}
                  className={`py-3 px-3 rounded-2xl border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-[0.99] ${
                    progress.defenseStatus === 'review'
                      ? 'border-amber-500/70 bg-amber-950/40 text-amber-300 shadow-sm'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Preciso revisar</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSetDefenseStatus('mastered')}
                  className={`py-3 px-3 rounded-2xl border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-[0.99] ${
                    progress.defenseStatus === 'mastered'
                      ? 'border-emerald-500/70 bg-emerald-950/40 text-emerald-300 shadow-sm'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Dominei a defesa</span>
                </button>
              </div>
            </div>

            {/* Banner de Módulo Concluído se status === 'completed' */}
            {status === 'completed' && (
              <div className="rounded-3xl border border-emerald-500/50 bg-emerald-950/30 p-5 space-y-3 animate-in fade-in duration-300">
                <div className="flex items-center gap-2.5 text-emerald-300">
                  <Trophy className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold text-emerald-200">
                      Módulo {String(module.order).padStart(2, '0')} Concluído!
                    </h4>
                    <p className="text-xs text-emerald-300/80">
                      Você dominou os 3 cenários de decisão e a defesa sob pressão.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {hasNextModule && onNextModule && (
                    <button
                      type="button"
                      onClick={onNextModule}
                      className="flex-1 py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                    >
                      <span>Próximo módulo</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBack}
                    className="py-3 px-4 rounded-2xl border border-emerald-800/60 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/40 text-xs font-semibold transition-colors"
                  >
                    Voltar à Trilha
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
