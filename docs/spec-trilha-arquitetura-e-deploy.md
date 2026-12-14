# Spec: Trilha Fechada de Arquitetura & Comunicação Sênior + Deploy GitHub Pages

- **Projeto Alvo:** `topics/tecnologia/logic-sprint` (`marcos-reis/logic-sprint`)
- **Stack / Playbook:** Vite 6 + React 19 + TypeScript 5.7 (strict) + Tailwind CSS v4 + `vite-plugin-pwa` + Vitest 3 (`playbooks/core.md`)
- **Objetivo de Negócio:** Entregar uma trilha offline finita de 8 módulos dentro do PWA `Logic Sprint` que une Arquitetura de Produção, Critérios Essenciais de DevOps/Segurança/IA e Liderança Técnica para Introvertidos — com Condição de Parada (*Stop Condition*) anti-*rabbit hole*, cenários interativos de decisão e treino de defesa oral de 90s — somada à migração de deploy automatizado para GitHub Pages e banner de atualização do PWA.

## 1. Escopo

### Entra (In Scope)
- Novo módulo de domínio `src/track/` (`types.ts`, `catalogPart1.ts`, `catalogPart2.ts`, `storage.ts`, `index.ts`) contendo **8 módulos fechados**:
  1. `boundaries-modeling` — Fronteiras & Modelagem de Sistemas
  2. `data-consistency` — Dados, Banco & Consistência em Produção
  3. `cache-concurrency` — Cache, Concorrência & Alta Vazão
  4. `messaging-composition` — Mensageria & Composição de Padrões
  5. `resilience-devops` — Resiliência, Observabilidade & DevOps Essencial
  6. `production-security` — Segurança Essencial de Produção
  7. `applied-ai-production` — IA Aplicada em Produção
  8. `introvert-tech-leadership` — Liderança Técnica para Introvertidos (Comunicação Sênior)
- Cada módulo possui obrigatoriamente **4 blocos estruturados**:
  1. **Mapa Mental & Dor Real:** resumo objetivo, dor real em produção, e o que muda com IA gerando código.
  2. **Stop Condition:** lista de itens `mustMaster` (✅ basta dominar para Sênior sólido) e lista `rabbitHoleTraps` (🛑 armadilhas para NÃO cavar agora).
  3. **Cenários de Decisão:** 3 cenários práticos por módulo (total: 24 cenários), cada um com contexto de incidente/trade-off, 3 opções de resposta (`A`, `B`, `C`), 1 opção correta (`correctOptionId`), explicação de por que a opção ingênua quebra (`whyNaiveBreaks`) e a composição sênior recomendada (`seniorComposition`).
  4. **Treino de Defesa em 90s:** 1 pergunta dura de entrevista/reunião, 3 âncoras reveláveis (`contextPain`, `decisionTradeoff`, `mitigationOps`), erro comum a evitar (`pitfallToAvoid`), cronômetro opcional de 90s e autoavaliação (`review` | `mastered`).
- Nova interface mobile-first (`src/components/TrackArena.tsx` e `src/components/TrackModuleDetail.tsx`) seguindo o design system escuro (`zinc-950`/`zinc-900`/`cyan-400`) do app.
- Adaptação da barra de navegação em `src/App.tsx` para **5 abas responsivas no smartphone** (`Mental`, `Algo`, `Cálculo`, `Base`, `Trilha`), mantendo badges de status e sem quebrar layout em 360px+.
- Atualização de PWA (`vite.config.ts` com `registerType: 'prompt'` + `cleanupOutdatedCaches: true`, `src/vite-env.d.ts`, `src/hooks/usePwaUpdate.ts`) com banner discreto *"Nova versão disponível — Atualizar agora"* e checagem ao retornar ao foco (`visibilitychange`).
- Workflow de deploy automático `.github/workflows/deploy-pages.yml` rodando `npm ci`, `npm test`, `npm run build` e publicando `./dist` no GitHub Pages via `actions/deploy-pages@v4`.

### Fica de Fora (Out of Scope)
- Sem chamadas de rede/IA em runtime (100% determinístico e offline).
- Sem gravação de áudio/microfone.
- Sem edição/criação de módulos pelo usuário.
- Sem alterar a lógica, testes ou chaves de `localStorage` das 4 abas existentes (`sprint`, `algo`, `sysdesign`, `fundamentals`).
- Sem modificações diretas no Worker da Cloudflare (decisão de migração para GitHub Pages).

## 2. Regras de Negócio & Edge Cases
- **Persistência isolada:** Chave `localStorage` própria `logic_sprint_arch_track_v1` com `schemaVersion: 1`.
- **Resiliência de storage:** Se `localStorage` estiver indisponível, vazio, com JSON corrompido ou com `schemaVersion` incompatível, fazer fallback seguro para estado inicial limpo sem quebrar a renderização.
- **Critério de conclusão do módulo:** Um módulo é considerado `completed` quando **todos** os seus cenários possuem `correctEver === true` **e** o treino de defesa está marcado como `defenseStatus === 'mastered'`.
- **Progresso parcial:** Um módulo é `in_progress` se `readCompleted === true` ou se pelo menos 1 cenário foi respondido ou se `defenseStatus !== 'unstarted'`, mas ainda não atingiu `completed`. Caso contrário, `not_started`.
- **Idempotência de respostas:** Responder novamente um cenário já acertado não regride `correctEver` para `false`, mas atualiza `lastOptionId` e incrementa `attempts`.
- **Reset:** Deve permitir zerar apenas o progresso da `Trilha` com confirmação explícita na UI, sem afetar as outras 4 abas.

## 3. Contratos, Dados & Side-Effects
- **Entradas / Saídas:** Interfaces TypeScript estritas em `src/track/types.ts` (compatível com `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- **Persistência:** `localStorage` client-side (zero backend).
- **Side-Effects & Falhas:**
  - Registro do Service Worker encapsulado em `src/hooks/usePwaUpdate.ts` usando `virtual:pwa-register/react`, com tratamento seguro de erro em `onRegisterError` (log estruturado sem derrubar a UI).
  - Workflow GitHub Actions falha rápido (*fail-fast*) se `npm test` ou `npm run build` falharem antes de publicar.

## 4. Critérios de Aceite (Testáveis)
- [ ] **Catálogo íntegro:** Exatamente 8 módulos com IDs únicos, ordem 1..8, 3 cenários válidos por módulo (24 no total), `correctOptionId` sempre presente nas opções, `mustMaster` e `rabbitHoleTraps` não vazios, e todas as 3 âncoras da Defesa 90s preenchidas.
- [ ] **Regras de progresso:** Transição exata `not_started` → `in_progress` → `completed` somente quando todos os cenários do módulo têm `correctEver: true` E `defenseStatus === 'mastered'`.
- [ ] **Borda / Resiliência:** `loadTrackState()` lida com JSON corrompido, campos ausentes ou `schemaVersion` diferente retornando estado inicial válido sem lançar exceção; `recordScenarioAnswer` preserva `correctEver: true` em tentativas subsequentes.
- [ ] **Regressão:** Todos os testes existentes (`engine`, `generators`, `algo`, `sysdesign`, `fundamentals`) + nova suíte `src/track.test.ts` passam 100% em `npm test`.
- [ ] **Build & PWA:** `npm run build` (`tsc -b && vite build`) passa sem erros e gera `dist/sw.js` e `dist/manifest.webmanifest` com caminhos relativos compatíveis com GitHub Pages (`/logic-sprint/`).
- [ ] **Deploy Pipeline:** `.github/workflows/deploy-pages.yml` válido, commitado e enviado para `origin/main`.

## 5. Decisões Descartadas (RFC/ADR leve)
- **Descartado:** Manter deploy manual/Cloudflare Worker via `wrangler` — **Motivo:** token local do `wrangler` expirado e deploy contínuo via GitHub Pages + Actions entrega automação direta a cada `git push` sem custo.
- **Descartado:** Criar 4 trilhas separadas (Liderança, Arquitetura, DevOps, Segurança) — **Motivo:** gera sobrecarga cognitiva e *choice overload*; unificar em 1 trilha fechada de 8 módulos com Stop Condition resolve o foco de Engenheiro Sênior.
- **Descartado:** Integrar a Trilha no motor de repetição espaçada de `Fundamentos` — **Motivo:** mantém domínios desacoplados e evita acoplamento prematuro de storage/UX.
