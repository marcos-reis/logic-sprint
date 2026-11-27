import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Code2,
  Copy,
  Cpu,
  Layers,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ALL_FUNDAMENTAL_STACKS,
  CONCEPTUAL_AXES,
  STACK_META,
  type ConceptualAxisId,
  type FundamentalStack,
  type FundamentalTopic,
} from '../fundamentals/types';
import { buildAIPrompt, copyToClipboard } from '../fundamentals/promptBuilder';

export interface FundamentalsExplorerViewProps {
  topics: readonly FundamentalTopic[];
  initialTopicId?: string;
  initialStack?: FundamentalStack;
  hasActiveWarmupSession: boolean;
  onReturnToWarmup?: () => void;
  onBackHome: () => void;
}

export const FundamentalsExplorerView: React.FC<FundamentalsExplorerViewProps> = ({
  topics,
  initialTopicId,
  initialStack = 'node',
  hasActiveWarmupSession,
  onReturnToWarmup,
  onBackHome,
}) => {
  const initialTopic = useMemo(() => {
    if (initialTopicId) {
      const found = topics.find((t) => t.id === initialTopicId);
      if (found) return found;
    }
    return topics[0];
  }, [topics, initialTopicId]);

  const [selectedAxis, setSelectedAxis] = useState<'all' | ConceptualAxisId>(
    initialTopic ? initialTopic.axisId : 'all',
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    initialTopic ? initialTopic.id : topics[0]?.id || '',
  );
  const [activeStack, setActiveStack] = useState<FundamentalStack>(initialStack);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const filteredTopics = useMemo(() => {
    if (selectedAxis === 'all') return topics;
    return topics.filter((t) => t.axisId === selectedAxis);
  }, [topics, selectedAxis]);

  const selectedTopic = useMemo(() => {
    const current = topics.find((t) => t.id === selectedTopicId);
    if (current) return current;
    return filteredTopics[0] || topics[0];
  }, [topics, selectedTopicId, filteredTopics]);

  const currentComparison = selectedTopic?.stacks[activeStack];

  const handleCopyCode = async () => {
    if (!currentComparison) return;
    const ok = await copyToClipboard(currentComparison.codeSnippet);
    if (ok) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyAIPrompt = async (focused?: FundamentalStack) => {
    if (!selectedTopic) return;
    const prompt = buildAIPrompt(selectedTopic, focused);
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 p-4 sm:p-6 pb-16">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          {hasActiveWarmupSession && onReturnToWarmup ? (
            <button
              type="button"
              onClick={onReturnToWarmup}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para a revisão</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              className="p-2 -ml-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Voltar</span>
            </button>
          )}

          <h1 className="text-lg sm:text-xl font-bold text-zinc-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <span>Base Poliglota de Fundamentos</span>
          </h1>
        </div>

        {/* Global AI Copy Button */}
        {selectedTopic && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyAIPrompt()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 border border-zinc-700/60 text-xs font-medium text-zinc-200 hover:text-cyan-300 transition-all cursor-pointer"
            >
              {copiedPrompt ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-semibold">
                    Contexto copiado!
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Copiar contexto para perguntar à IA</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Axis Filter Pills */}
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          Eixos Conceituais
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedAxis('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              selectedAxis === 'all'
                ? 'bg-cyan-500 text-zinc-950 shadow-md shadow-cyan-950/40 font-bold'
                : 'bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            Todos ({topics.length})
          </button>
          {CONCEPTUAL_AXES.map((axis) => {
            const count = topics.filter((t) => t.axisId === axis.id).length;
            const isSelected = selectedAxis === axis.id;
            return (
              <button
                key={axis.id}
                type="button"
                onClick={() => setSelectedAxis(axis.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-cyan-500 text-zinc-950 shadow-md shadow-cyan-950/40 font-bold'
                    : 'bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 border border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span>{axis.title.split(',')[0]}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-zinc-950/30 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic Cards / Selector */}
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          Tópicos Disponíveis ({filteredTopics.length})
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredTopics.map((t) => {
            const isSelected = t.id === selectedTopic?.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTopicId(t.id)}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-cyan-500/10 border-cyan-500/50 shadow-md shadow-cyan-950/30 ring-1 ring-cyan-500/30'
                    : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <span className="text-[10px] font-semibold text-cyan-400 truncate">
                  {t.axisTitle}
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold line-clamp-2 ${
                    isSelected ? 'text-zinc-100 font-bold' : 'text-zinc-300'
                  }`}
                >
                  {t.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Topic Detailed Breakdown */}
      {selectedTopic && (
        <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 sm:p-6 flex flex-col gap-6 shadow-xl backdrop-blur-sm mt-2">
          {/* Topic Title & Question */}
          <div className="flex flex-col gap-3 border-b border-zinc-800 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                {selectedTopic.axisTitle}
              </span>
              <div className="flex items-center gap-1">
                {selectedTopic.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[10px] bg-zinc-800 text-zinc-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-zinc-100 leading-snug">
              {selectedTopic.title}
            </h2>

            {/* Question Callout */}
            <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-4 flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Pergunta de Entrevista Técnica
              </span>
              <p className="text-sm sm:text-base font-medium text-zinc-100 leading-relaxed">
                &ldquo;{selectedTopic.question}&rdquo;
              </p>
            </div>
          </div>

          {/* Conceptual Anchors: Metaphor & Technical Explanation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Metaphor */}
            <div className="flex flex-col gap-1.5 bg-amber-500/5 border border-amber-500/20 rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-wider">
                <Lightbulb className="w-4 h-4" />
                <span>Metáfora Mental</span>
              </div>
              <p className="text-zinc-200 text-xs sm:text-sm italic leading-relaxed">
                &ldquo;{selectedTopic.metaphor}&rdquo;
              </p>
            </div>

            {/* Technical Explanation */}
            <div className="flex flex-col gap-1.5 bg-zinc-950/70 border border-zinc-800 rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                <MessageSquare className="w-4 h-4" />
                <span>Fala Técnica (Sustentação Sênior)</span>
              </div>
              <p className="text-zinc-200 text-xs sm:text-sm leading-relaxed">
                {selectedTopic.technicalExplanation}
              </p>
            </div>
          </div>

          {/* Runtime Stacks Tabs */}
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
              <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-cyan-400" />
                Comparativo de Runtimes
              </span>
              <span className="text-xs text-zinc-400">
                Selecione a stack para ver o mecanismo e código
              </span>
            </div>

            {/* Mobile-first 4 Stack Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_FUNDAMENTAL_STACKS.map((stack) => {
                const meta = STACK_META[stack];
                const isActive = activeStack === stack;
                return (
                  <button
                    key={stack}
                    type="button"
                    onClick={() => setActiveStack(stack)}
                    className={`py-2.5 px-3 rounded-xl border font-semibold text-xs transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      isActive
                        ? `${meta.badgeBg} ${meta.borderColor} ${meta.textColor} ring-1 ring-cyan-400/40 shadow-sm font-bold`
                        : 'bg-zinc-900/60 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                    }`}
                  >
                    <span className="text-xs sm:text-sm">{meta.name}</span>
                    <span className="text-[10px] opacity-75 font-mono">
                      .{meta.fileExt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Stack Details */}
            {currentComparison && (
              <div className="flex flex-col gap-4 mt-2">
                {/* Runtime Label Badge */}
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-medium ${STACK_META[activeStack].badgeBg} ${STACK_META[activeStack].borderColor} ${STACK_META[activeStack].textColor}`}
                  >
                    Runtime: {STACK_META[activeStack].runtimeLabel}
                  </span>
                </div>

                {/* 3 Structured Blocks */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* 1. Mecanismo do Runtime */}
                  <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-3.5 flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      Mecanismo do Runtime
                    </span>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {currentComparison.runtimeMechanism}
                    </p>
                  </div>

                  {/* 2. Sintoma de Falha sob Carga */}
                  <div className="bg-zinc-950/70 border border-rose-500/20 rounded-xl p-3.5 flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-rose-400" />
                      Sintoma sob Carga
                    </span>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {currentComparison.failureSymptom}
                    </p>
                  </div>

                  {/* 3. Padrão Idiomático de Correção */}
                  <div className="bg-zinc-950/70 border border-emerald-500/20 rounded-xl p-3.5 flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Padrão Idiomático
                    </span>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {currentComparison.idiomaticFix}
                    </p>
                  </div>
                </div>

                {/* Code Snippet Box */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                        Código Comparativo: Problema vs. Solução
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                        .{STACK_META[activeStack].fileExt}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-zinc-100 text-xs font-medium transition-all cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400 font-semibold text-[11px]">
                            Copiado!
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-zinc-400" />
                          <span className="text-[11px]">Copiar código</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs font-mono leading-relaxed text-zinc-200">
                    <code>{currentComparison.codeSnippet}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
