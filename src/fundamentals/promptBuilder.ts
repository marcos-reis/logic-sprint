import {
  ALL_FUNDAMENTAL_STACKS,
  type FundamentalStack,
  type FundamentalTopic,
  STACK_META,
} from './types';

export function buildAIPrompt(
  topic: FundamentalTopic,
  focusedStack?: FundamentalStack,
): string {
  const stacksToInclude = focusedStack
    ? [focusedStack]
    : ALL_FUNDAMENTAL_STACKS;

  const stackBlocks = stacksToInclude
    .map((s) => {
      const meta = STACK_META[s];
      const comparison = topic.stacks[s];
      return `### ${meta.name}
- **Mecanismo do Runtime:** ${comparison.runtimeMechanism}
- **Sintoma de Falha sob Carga:** ${comparison.failureSymptom}
- **Padrão Idiomático de Correção:** ${comparison.idiomaticFix}

\`\`\`${meta.fileExt}
${comparison.codeSnippet}
\`\`\``;
    })
    .join('\n\n');

  return `# Contexto Técnico: ${topic.axisTitle} — ${topic.title}

## Pergunta de Entrevista Técnica
> "${topic.question}"

## Âncoras Conceituais
- **Metáfora Mental:** ${topic.metaphor}
- **Sustentação Técnica:** ${topic.technicalExplanation}

## Comparativo Poliglota (${stacksToInclude.length === 1 ? STACK_META[stacksToInclude[0]].name : '4 Runtimes: Node, .NET, Python, Go'})
${stackBlocks}

---
## Prompt para aprofundamento com IA:
Estou treinando para entrevistas técnicas seniores usando o Logic Sprint. Analise o caso de uso acima, compare os trade-offs de baixo nível entre esses runtimes e me faça uma pergunta técnica desafiadora de follow-up sobre este fundamento.`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to execCommand if clipboard API is blocked
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textarea);
    return successful;
  } catch {
    return false;
  }
}
