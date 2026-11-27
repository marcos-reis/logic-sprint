# Briefing de Produto & Arquitetura: Logic Sprint — Módulo de Fundamentos Transversais (Poliglota)

**Fontes consolidadas (`ai-memory`):**
- `sessions/4732587f-145a-5df2-9cf2-516c00fc3488.md` (16/11/2026) — *Criação e Publicação do Logic Sprint PWA Offline*
- `sessions/b42edd1a-074d-5b0e-afa8-516ed6532cb6.md` (23/11/2026) — *Debrief de Entrevista de Triagem e Estratégia de Treino Técnico Poliglota*
- `sessions/441159e1-2466-585f-b129-e441650a77ac.md` (23–24/11/2026) — *Retrospectiva de Preparação Técnica e Arquitetura do LinkedIn Hunter*

---

## 1. Contexto Atual do Produto
O **Logic Sprint** (`topics/tecnologia/logic-sprint/`, repositório `marcos-reis/logic-sprint`) é um PWA **100% client-side, determinístico e offline-first** (Vite, React, TypeScript, Tailwind CSS, `vite-plugin-pwa`, persistência isolada via `localStorage`), com foco em treino rápido no celular. Hoje possui três abas independentes:
1. **Sprint Mental:** cálculo numérico exato e raciocínio lógico formal.
2. **Algoritmos ("Caminho das Pedras"):** decomposição em 4 degraus com restrições explicadas e trace passo a passo.
3. **System Design (*Back-of-the-Envelope*):** estimativas paramétricas de tráfego, RPS, concorrência, armazenamento e throughput.

---

## 2. Problemas Identificados & Motivação da Evolução
A partir da retrospectiva de entrevistas técnicas reais e do uso contínuo do app e do Anki, surgiram **quatro dores centrais**:

1. **Construir com IA vs. Memória Ativa sob pressão:** Usar IA no dia a dia treina reconhecimento (*"sei se está certo quando vejo"*), mas entrevistas técnicas e discussões de arquitetura exigem **memória ativa organizada** para articular decisões e trade-offs verbalmente sem apoio externo.
2. **Limitação do Anki para visão comparativa:** O algoritmo de repetição espaçada do Anki dispersa cards no tempo, quebrando a conexão simultânea de um mesmo conceito entre diferentes stacks.
3. **Metáfora sem sustentação técnica formal:** Entender conceitos apenas por metáforas (ex.: *"passar o microfone"* para explicar lock/GIL ou `useEffect`) acelera a assimilação, mas gera insegurança na hora de sustentar a explicação com vocabulário técnico formal.
4. **Ausência de gatilho de retorno no app atual:** O Logic Sprint hoje funciona como uma **biblioteca** (*"quando precisar, eu abro"*), sem uma **fila diária curta de aquecimento** (*"você tem 5 itens hoje, leva 4 minutos"*) que crie hábito diário de retorno.

---

## 3. Visão da Solução: Fundamentos Transversais Poliglotas (4 Linguagens)
Em vez de estudar cada stack isoladamente, o novo módulo organiza o aprendizado por **Eixos Conceituais Comparativos**, apresentando **o mesmo problema / mesmo caso de uso** sob o ponto de vista e o código equivalente das **4 stacks principais**:
- **Node.js (TypeScript / JavaScript)**
- **.NET / C#**
- **Python**
- **Go (Golang)**

### Exemplo-Âncora Definido nas Sessões
- **Eixo:** Concorrência, I/O e Bloqueio de Runtime.
- **Caso de uso único:** uma função assíncrona chamando uma operação síncrona bloqueante (CPU-bound ou I/O síncrono) e degradando a vazão do serviço.
- **Comparação lado a lado nas 4 linguagens:**
  - **Node.js:** Single-thread Event Loop (`libuv`) — bloqueio na thread principal congela todas as requisições concorrentes.
  - **Python:** `asyncio` + GIL — chamadas bloqueantes travam o event loop; trabalho CPU-bound exige isolamento via `multiprocessing`.
  - **.NET / C#:** `Task` / `ThreadPool` starvation, alocação e pressão no GC / DI.
  - **Go:** Goroutines + Scheduler M:N — como o runtime lida com syscalls bloqueantes, canais e limites de concorrência.

---

## 4. Arquitetura Funcional: 2 Camadas Conectadas com Exploração Guiada

Para atender o padrão natural de estudo em **"threads paralelas"** (abrir uma curiosidade técnica, mergulhar fundo e retornar ao ponto exato sem se perder), a experiência é dividida em duas camadas integradas:

### Camada 1 — Fila Diária de Aquecimento Técnico (Cards de 20–30s)
- **Papel:** Gatilho rápido de retorno diário (rotina curta de 15–20 min/dia ou 5 itens rápidos) para manter conceitos quentes na ponta da língua.
- **Frente do Card:** Pergunta real de entrevista (ex.: *"Por que uma operação síncrona bloqueante derruba um serviço assíncrono — e como isso aparece em Node, .NET/C#, Python e Go?"*).
- **Ação do Usuário:** Responder **em voz alta (20–30 segundos)**, sem necessidade de digitação.
- **Verso do Card (Regra da Metáfora em 2 Camadas):**
  1. **Metáfora (1 linha):** âncora rápida para destravar o modelo mental.
  2. **Fala Técnica (2–3 frases formais):** sustentação concisa com vocabulário arquitetural pronto para entrevista sênior.
  3. **Chips clicáveis de Ponte Transversal:** links diretos para abrir o mesmo caso de uso em código nas 4 linguagens (`Node.js`, `.NET / C#`, `Python`, `Go`).
- **Avaliação Espaçada em 2 Botões:**
  - `Sustentei bem` vs. `Travei / Ficou raso` — recalcula automaticamente a próxima revisão na fila diária persistida em `localStorage` (ex.: `logic_sprint_fundamentals_v1`).

### Camada 2 — Base de Fundamentos Transversais (Exploração Livre + Retorno Preservado)
- **Acesso duplo:** Acessível tanto diretamente pelo menu do app (como base de consulta estruturada) quanto pelos chips do verso de um card durante a fila diária.
- **Estrutura de cada Fundamento:**
  - Apresentação do **mesmo caso de uso** escrito em código equivalente nas 4 stacks (**Node.js, .NET/C#, Python, Go**).
  - Destaque comparativo para: mecanismo do runtime, sintoma de falha sob carga e padrão idiomático de correção.
- **Navegação com Retorno Preservado:** Ao navegar de um card da fila diária para aprofundar em uma linguagem/fundamento, o estado da sessão de revisão permanece preservado com botão explícito `← Voltar para a revisão`.
- **Atalho para IA Externa (Fase 1):** Botão `"Copiar contexto para perguntar à IA"` que copia o conceito + trecho comparativo pronto para colar em uma sessão de chat paralela sem precisar reexplicar o contexto do zero.

---

## 5. Escopo e Fronteiras (Fase 1 vs. Fase 2)
- **Fase 1 (Escopo desta evolução — 100% Client-Side / Offline-First):**
  - Mantém a arquitetura estática atual do Logic Sprint (zero backend, zero API keys, deploy contínuo no Cloudflare Pages, `localStorage` dedicado).
  - Inclui: Fila Diária de Aquecimento (2 botões + agendamento espaçado), Regra da Metáfora em 2 Camadas, Base Comparativa nas 4 linguagens (Node.js, .NET/C#, Python, Go), navegação com retorno preservado e botão `"Copiar contexto para perguntar à IA"`.
- **Fase 2 (Fora de escopo agora — Estacionada):**
  - IA embarcada dentro do app para chat contextualizado em runtime (exigiria backend server-side).
