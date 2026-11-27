import React, { useState } from 'react';
import {
  X,
  Clock,
  Lightbulb,
  Mic,
  Copy,
  Check,
  ChevronRight,
  Sparkles,
  XCircle,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import {
  ALL_FUNDAMENTAL_STACKS,
  STACK_META,
  type FundamentalRating,
  type FundamentalStack,
  type FundamentalTopic,
} from '../fundamentals/types';
import { buildAIPrompt, copyToClipboard } from '../fundamentals/promptBuilder';

export interface FundamentalsWarmupViewProps {
  topic: FundamentalTopic;
  currentIndex: number;
  totalCount: number;
  isFlipped: boolean;
  elapsedMs: number;
  onFlip: () => void;
  onRate: (rating: FundamentalRating) => void;
  onExploreStack: (topicId: string, stack: FundamentalStack) => void;
  onExit: () => void;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FundamentalsWarmupView: React.FC<FundamentalsWarmupViewProps> = ({
  topic,
  currentIndex,
  totalCount,
  isFlipped,
  elapsedMs,
  onFlip,
  onRate,
  onExploreStack,
  onExit,
}) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    const prompt = buildAIPrompt(topic);
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  const progressPercent =
    totalCount > 0 ? Math.round(((currentIndex + 1) / totalCount) * 100) : 0;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 p-4 sm:p-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          {/* Exit Button */}
          <button
            type="button"
            onClick={onExit}
            className="p-2 -ml-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all flex items-center gap-1.5 cursor-pointer"
            aria-label="Encerrar revisão"
          >
            <X className="w-5 h-5" />
            <span className="text-xs sm:text-sm font-medium">Sair</span>
          </button>

          {/* Card Indicator */}
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-semibold text-zinc-300">
              Card{' '}
              <span className="text-cyan-400 font-mono font-bold">
                {currentIndex + 1}
              </span>{' '}
              / <span className="font-mono text-zinc-400">{totalCount}</span>
            </span>
          </div>

          {/* Formatted Timer */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono font-bold text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>{formatTime(elapsedMs)}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Flashcard Card Container */}
      <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 sm:p-6 flex flex-col gap-5 shadow-lg backdrop-blur-sm">
        {/* Header: Conceptual Axis Badge & Title */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {topic.axisTitle}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-zinc-100 leading-snug">
            {topic.title}
          </h2>
        </div>

        {/* Question Box (Front & Back) */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-4 sm:p-5 flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Pergunta de Entrevista Técnica
          </span>
          <p className="text-base sm:text-lg font-medium text-zinc-100 leading-relaxed">
            &ldquo;{topic.question}&rdquo;
          </p>
        </div>

        {/* FRONT OF CARD (!isFlipped) */}
        {!isFlipped ? (
          <div className="flex flex-col gap-5 pt-2">
            {/* Verbal reminder */}
            <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs sm:text-sm font-medium">
              <Mic className="w-4 h-4 shrink-0 text-amber-400" />
              <span>Responda em voz alta (20–30s) antes de virar o card</span>
            </div>

            {/* Flip CTA */}
            <button
              type="button"
              onClick={onFlip}
              className="w-full py-3.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-98 text-zinc-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/40 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Revelar Resposta (Metáfora + Fala Técnica)</span>
            </button>
          </div>
        ) : (
          /* BACK OF CARD (isFlipped) */
          <div className="flex flex-col gap-5 pt-1">
            {/* 1. Metáfora (1 linha) */}
            <div className="flex flex-col gap-1.5 bg-amber-500/5 border border-amber-500/20 rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-wider">
                <Lightbulb className="w-4 h-4" />
                <span>Metáfora Mental</span>
              </div>
              <p className="text-zinc-200 text-sm sm:text-base italic leading-relaxed">
                &ldquo;{topic.metaphor}&rdquo;
              </p>
            </div>

            {/* 2. Fala Técnica (Sustentação Sênior) */}
            <div className="flex flex-col gap-1.5 bg-zinc-950/70 border border-zinc-800 rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                <Mic className="w-4 h-4" />
                <span>Fala Técnica (Sustentação Sênior)</span>
              </div>
              <p className="text-zinc-200 text-sm sm:text-base leading-relaxed">
                {topic.technicalExplanation}
              </p>
            </div>

            {/* 3. Ponte Transversal — Ver código nas 4 stacks */}
            <div className="flex flex-col gap-2 bg-zinc-950/40 border border-zinc-800/80 rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-semibold">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Ponte Transversal — Ver código nas 4 stacks:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ALL_FUNDAMENTAL_STACKS.map((stack) => {
                  const meta = STACK_META[stack];
                  return (
                    <button
                      key={stack}
                      type="button"
                      onClick={() => onExploreStack(topic.id, stack)}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border ${meta.badgeBg} ${meta.borderColor} ${meta.textColor} hover:brightness-125 transition-all text-xs font-semibold cursor-pointer group`}
                    >
                      <span>{meta.shortName}</span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Botão Secundário: Copiar contexto para perguntar à IA */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/60 text-xs font-medium text-zinc-300 hover:text-zinc-100 transition-all cursor-pointer"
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
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Copiar contexto para perguntar à IA</span>
                  </>
                )}
              </button>
            </div>

            {/* 5. Botões fixos/destacados de avaliação espaçada */}
            <div className="pt-2 border-t border-zinc-800/80 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-zinc-400 text-center uppercase tracking-wider">
                Como foi a sua resposta em voz alta?
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onRate('stumbled')}
                  className="py-3 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 active:scale-98 border border-rose-500/30 text-rose-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                >
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Travei / Ficou raso</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRate('sustained')}
                  className="py-3 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-98 border border-emerald-500/40 text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Sustentei bem</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
