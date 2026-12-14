import type { TrackModule } from './types';

export const TRACK_MODULES_PART_2: readonly TrackModule[] = [
  {
    id: 'resilience-devops',
    order: 5,
    title: 'Resiliência, Observabilidade & DevOps Essencial',
    shortTitle: 'Resiliência & DevOps',
    subtitle: 'Lente de Arquiteto: Blast Radius, Fallbacks, SIGTERM, Métricas RED e Migrações Zero-Downtime',
    estimatedMinutes: 18,
    mentalMap:
      'Resiliência em sistemas distribuídos não é tentar impedir qualquer falha, mas limitar estritamente o raio de explosão (Blast Radius). Todo I/O remoto precisa de timeout agressivo e fallback previsível. A observabilidade deve correlacionar eventos de ponta a ponta (correlation_id) e focar no que o cliente sente (métricas RED: Rate, Errors, Duration). No ciclo de deploy, os processos morrem com elegância (SIGTERM finalizando requisições em voo) e as migrações de banco nunca quebram o código da versão anterior (padrão Expand-Contract).',
    productionPain:
      'Quando um parceiro ou serviço externo degrada para 20 segundos de latência, o pool de conexões e threads da aplicação esgota em segundos, derrubando endpoints críticos não relacionados. Em deploys, conexões ativas são abortadas abruptamente no meio e migrações que renomeiam colunas geram erro 500 imediato antes de o novo container subir.',
    aiEraShift:
      'Com geradores de código acelerando o volume de pull requests e features entregues, o risco de regressões e acoplamentos catastróficos em produção explode. O diferencial sênior não é mais escrever o client HTTP, mas limitar o Blast Radius com Circuit Breakers, instrumentar métricas acionáveis (p95/p99) e garantir rollbacks instantâneos sem corrupção de banco.',
    stopCondition: {
      mustMaster: [
        'Diferenciar e aplicar Timeouts estritos (connect vs read) com Circuit Breaker e Fallbacks degradados.',
        'Implementar ciclo de vida de desligamento gracioso (SIGTERM, drain de conexões HTTP e conclusão de workers).',
        'Instrumentar logs estruturados em JSON com correlation_id / trace_id propagados via headers de ponta a ponta.',
        'Projetar migrações de banco no modelo Expand-Contract (add column nullable -> backfill -> deploy código -> drop legado).',
        'Definir alertas com base em Golden Signals / Métricas RED (Rate, Errors, Duration) e percentis p95/p99.',
      ],
      rabbitHoleTraps: [
        'Gastar semanas configurando malhas de serviço pesadas (Service Meshes) quando timeouts no client resolvem 95% das dores.',
        'Criar dashboards gigantes no Grafana com centenas de gráficos de CPU e memória que ninguém consulta durante um incidente.',
        'Montar pipelines de Canary Deployment complexos com scripts frágeis antes de ter um rollback de 1 clique operante.',
      ],
    },
    scenarios: [
      {
        id: 'm5-s1',
        title: 'Cascata de Falhas por Latência em API de Terceiros',
        context:
          'Um gateway de pagamento parceiro começou a responder requisições com 25 a 30 segundos de latência (em vez dos habituais 400ms). Em menos de 2 minutos, todo o seu e-commerce caiu: os usuários não conseguiam nem carregar a página inicial nem ver detalhes de produtos, pois o pool de conexões e threads do servidor web foi esgotado.',
        options: [
          {
            id: 'A',
            label:
              'Aumentar o pool de threads e conexões HTTP do servidor web e dobrar as réplicas de pods para aguentar o volume de chamadas pendentes.',
          },
          {
            id: 'B',
            label:
              'Definir connect timeout em 1s, read timeout estrito em 3s, encapsular a chamada em um Circuit Breaker com fail-fast e retornar fallback degradado amigável.',
          },
          {
            id: 'C',
            label:
              'Mover a chamada de pagamento síncrona para polling no frontend com intervalo de 5 segundos até que a API parceira normalize.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Aumentar o pool de conexões e pods apenas adia o colapso por alguns instantes: com latência de 30s, qualquer tráfego acumula milhares de conexões presas e devora a memória do cluster, amplificando o Blast Radius para o sistema inteiro.',
        seniorComposition:
          'A abordagem sênior isola o Blast Radius: connect timeout curto (1s) para falhas de rede imediatas, read timeout rígido (3s) para frear lentidão, e Circuit Breaker para abrir e cortar requisições quando a taxa de erro passar do limiar, respondendo com fallback imediato sem prender recursos.',
      },
      {
        id: 'm5-s2',
        title: 'Downtime em Deploy por Aborto de Conexões e Migração Quebrada',
        context:
          'Durante um deploy rotineiro ao meio-dia, centenas de clientes relataram erro 502 Bad Gateway e pagamentos foram debitados sem finalizar o pedido. Ao mesmo tempo, um bug no novo release forçou o rollback, mas o sistema anterior não subiu porque a migração havia acabado de renomear uma coluna do banco de dados.',
        options: [
          {
            id: 'A',
            label:
              'Restringir deploys para janelas de manutenção de madrugada e configurar o orquestrador para enviar SIGKILL imediato e limpar containers travados.',
          },
          {
            id: 'B',
            label:
              'Pausar todo o tráfego no load balancer por 10 minutos, aplicar a migração no banco e reiniciar os containers manualmente.',
          },
          {
            id: 'C',
            label:
              'Implementar Graceful Shutdown ouvindo SIGTERM para dar drain no tráfego HTTP antes do encerramento e adotar o padrão Expand-Contract para manter migrações backwards-compatible.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Janelas de madrugada e SIGKILL forçado matam requisições transacionais em voo no meio da execução, gerando inconsistências graves no banco. Além disso, renomear colunas diretamente quebra o código anterior, tornando o rollback inviável sem restauração de backup.',
        seniorComposition:
          'Engenharia de deploy contínuo exige dois pilares: Graceful Shutdown (o processo recebe SIGTERM, para de aceitar novos requests, drena as conexões em voo por até 30s e finaliza limpo) e padrão Expand-Contract (adiciona nova coluna nullable, faz dual-write/backfill, sobe novo código e só depois descarta a coluna antiga).',
      },
      {
        id: 'm5-s3',
        title: 'Incidente às Escuras: Logs Caóticos sem Rastreabilidade',
        context:
          'Clientes corporativos relatam intermitência de 500 no checkout. Ao abrir a ferramenta de logs, a equipe encontra milhares de linhas de texto desestruturado com stacktraces misturados de múltiplos requests concorrentes. Não há como saber qual requisição iniciou qual operação nem identificar se o problema afeta 0.1% ou 20% das pessoas.',
        options: [
          {
            id: 'A',
            label:
              'Padronizar logs estruturados em JSON contendo correlation_id único propagado via headers em todo o ciclo de vida e monitorar métricas RED (Rate, Errors, Duration) com p95/p99.',
          },
          {
            id: 'B',
            label:
              'Instalar um agente de APM invasivo com profiler em nível de linha de código ativado em 100% das requisições e logar stacktrace de todas as operações.',
          },
          {
            id: 'C',
            label:
              'Alterar o log-level da aplicação em produção para DEBUG e rodar comandos grep e awk nos arquivos de log diretamente dentro do container do cluster.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Ligar profiling em 100% ou nível DEBUG gera sobrecarga monstruosa de CPU/disco e inunda os desenvolvedores com gigabytes de ruído ilegível sem nenhuma linha de correlação entre as chamadas do usuário e os serviços internos.',
        seniorComposition:
          'A disciplina de observabilidade sênior apoia-se em Logs Estruturados (JSON com campos fixos de tenant_id, user_id e correlation_id propagado por todos os microsserviços) e Métricas RED (Rate de requisições, Errors percentuais e Duration monitorada por p95/p99 em vez de médias ilusórias).',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que gastar tempo com padrão Expand-Contract e migração em 3 etapas se podemos agendar uma janela rápida de manutenção de 5 minutos na madrugada e rodar tudo de uma vez?',
      anchors: {
        contextPain:
          'Janelas de manutenção quebram a disponibilidade contínua, criam ansiedade na equipe e falham silenciosamente: se a migração travar ou o novo código tiver um bug crítico, o rollback de uma tabela renomeada ou coluna dropada se torna quase impossível sem restaurar backups de terabytes.',
        decisionTradeoff:
          'Optamos pela disciplina de Expand-Contract (adicionar coluna nullable ou nova tabela, sincronizar dados com dual-write/backfill, virar a leitura e só depois remover o legado). O custo é gerenciar 2 ou 3 deploys pequenos em vez de 1, mas o ganho é risco zero de parada e rollback instantâneo e seguro.',
        mitigationOps:
          'Automatizamos linter de migrações no CI para vetar DDL destrutivo (DROP COLUMN, RENAME, locks exclusivos em tabelas grandes) e mantemos feature flags desacoplando deploy de código da ativação de negócio.',
      },
      pitfallToAvoid:
        'Nunca ceda à tentação de renomear ou remover colunas vivas no mesmo commit que altera o código de leitura: se precisar abortar o deploy, a versão anterior quebrará instantaneamente.',
    },
  },
  {
    id: 'production-security',
    order: 6,
    title: 'Segurança Essencial de Produção',
    shortTitle: 'Segurança em Produção',
    subtitle: 'Lente de Arquiteto: AuthN vs AuthZ, Multi-tenant Seguro (Anti-IDOR), JWT Pragmático e OWASP de APIs',
    estimatedMinutes: 20,
    mentalMap:
      'Segurança na camada da aplicação não depende de magia, mas de invariantes determinísticos. Autenticação (AuthN) apenas prova quem é o ator; Autorização (AuthZ) decide se aquele ator pode acessar aquele recurso específico naquele instante. O isolamento multi-tenant precisa ser garantido no motor de dados através do tenant_id extraído com segurança da sessão criptográfica, jamais aceito cegamente de query strings ou bodies. Na fronteira da API, todo payload é sanitizado via esquemas fechados contra Mass Assignment e segredos nunca tocam logs ou repositórios.',
    productionPain:
      'Vazamento catastrófico de dados entre clientes concorrentes porque um endpoint GET /invoices/:id checa se o usuário está logado, mas não valida se o invoice pertence ao company_id dele (IDOR/BOLA). Usuários escalam privilégios enviando { role: "admin" } em um formulário de perfil comum porque o payload foi repassado direto para o método update() do ORM.',
    aiEraShift:
      'Modelos de IA e assistentes de código frequentemente geram endpoints padrão sem conferência de tenant scoping e usando atalhos de persistência direta (update(req.body)). O engenheiro sênior atua como o filtro de contenção que impõe esquemas estritos (Zod/Pydantic), Row-Level Security e validações de ownership em cada camada.',
    stopCondition: {
      mustMaster: [
        'Prevenir vulnerabilidades BOLA/IDOR injetando escopo de tenant_id/user_id do token em todas as queries.',
        'Mitigar Mass Assignment com DTOs e esquemas estritos (white-listing de atributos permitidos no parser).',
        'Desenhar ciclo de vida seguro de JWT: access tokens de curta duração (5-15 min) com refresh token rotativo e revogação.',
        'Blindar APIs contra Rate Limit abusivo em endpoints sensíveis (login, reset de senha, webhooks).',
        'Higienizar logs estruturados mascarando PII (Personally Identifiable Information) e credenciais.',
      ],
      rabbitHoleTraps: [
        'Tentar construir do zero um framework criptográfico proprietário para tokens em vez de usar padrões estabelecidos e auditados.',
        'Discutir permissões ABAC ultra-granulares de microrregras para um sistema que precisa apenas de RBAC bem isolado por tenant.',
        'Depender exclusivamente de WAF externo para bloquear injeções e falhas lógicas que deveriam ser tratadas no código.',
      ],
    },
    scenarios: [
      {
        id: 'm6-s1',
        title: 'Quebra de Isolamento Multi-tenant via BOLA / IDOR',
        context:
          'Em um sistema SaaS de gestão de contratos, um usuário autenticado da Empresa A alterou o ID da URL de /api/contracts/1042 para /api/contracts/1043 e conseguiu visualizar o contrato confidencial e valores negociados pela Empresa B, concorrente direta.',
        options: [
          {
            id: 'A',
            label:
              'Ofuscar o ID do contrato gerando um hash MD5 criptografado no frontend antes de disparar a requisição HTTP.',
          },
          {
            id: 'B',
            label:
              'Adicionar um middleware que valida se o header customizado X-Tenant-Id enviado pelo cliente bate com um tenant válido no banco.',
          },
          {
            id: 'C',
            label:
              'Garantir que a query no repositório filtre obrigatoriamente por contract_id AND tenant_id, extraindo o tenant_id exclusivamente do token autenticado no servidor.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Ofuscar IDs ou confiar em headers enviados pelo cliente (X-Tenant-Id) é falácia de segurança por obscuridade: qualquer invasor pode inspecionar o tráfego, decodificar o ID ou forjar headers livremente para acessar contas vizinhas.',
        seniorComposition:
          'A autorização (AuthZ) sênior nunca delega o escopo ao cliente. O identificador do tenant deve ser extraído das credenciais verificadas do token (ou sessão) e injetado de forma compulsória na camada de dados (via cláusula WHERE tenant_id = :tenantId ou Row-Level Security no banco).',
      },
      {
        id: 'm6-s2',
        title: 'Sessões Eternas em localStorage sem Rotação nem Revogação',
        context:
          'Uma aplicação armazena JWTs com prazo de validade de 30 dias diretamente no localStorage do navegador para evitar deslogar o usuário. Um funcionário teve seu computador infectado por uma extensão maliciosa que exfiltrou o token. Mesmo após o administrador bloquear a conta do usuário, o token vazado continuou acessando a API livremente.',
        options: [
          {
            id: 'A',
            label:
              'Adotar Access Token de vida curta (5 a 15 min) em memória ou cookie restrito, acompanhado de Refresh Token HttpOnly com rotação a cada uso e blacklist/revogação no backend.',
          },
          {
            id: 'B',
            label:
              'Aumentar o algoritmo de assinatura do JWT para HMAC-SHA-512 e manter a expiração em 30 dias no localStorage com encriptação AES no browser.',
          },
          {
            id: 'C',
            label:
              'Guardar a senha do usuário em um cookie encriptado para que a aplicação reautentique automaticamente em background sempre que o token for invalidado.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Aumentar o poder da cifra ou tentar encriptar dados no browser com JavaScript não impede XSS nem exfiltração; e tokens de 30 dias stateless não podem ser revogados sem reestruturar a validação no servidor.',
        seniorComposition:
          'A arquitetura recomendada combina conveniência e segurança: Access Token volátil de curta vida (mitigando a janela de roubo) e Refresh Token protegido em cookie HttpOnly/Secure com rotação automática a cada renovação e controle de revogação centralizado (ex: Redis ou banco).',
      },
      {
        id: 'm6-s3',
        title: 'Escalação de Privilégio por Mass Assignment e Vazamento em Logs',
        context:
          'Um atacante cadastrou-se como cliente comum e enviou no payload do endpoint PATCH /api/users/me o campo extra { role: "admin", creditLimit: 999999 }. O backend utilizou orm.update(req.body) diretamente. Ao dar erro de validação em um campo posterior, o handler de exceção despejou o dump do objeto e as credenciais do banco no log de produção.',
        options: [
          {
            id: 'A',
            label:
              'Desativar o verbo HTTP PATCH em toda a aplicação e migrar a API para chamadas RPC privadas para evitar inspeção de tráfego.',
          },
          {
            id: 'B',
            label:
              'Implementar DTOs com validação estrita (whitelist) descartando campos não previstos e encapsular o tratamento de erros para mascarar segredos e PII nos logs.',
          },
          {
            id: 'C',
            label:
              'Criar triggers manuais no banco de dados para impedir alterações na coluna role e desativar totalmente os logs da aplicação em produção.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Triggers manuais e banir o método PATCH mascaram a raiz do problema sem resolvê-lo, enquanto desativar logs cega a observabilidade da engenharia durante incidentes reais.',
        seniorComposition:
          'A fronteira da API deve operar com Validação em Lista Branca (White-listing via DTOs/Schemas tipo Zod/Pydantic que ignoram ou rejeitam chaves intrusas) e um filtro central de logging que sanitiza senhas, tokens e credenciais de infraestrutura antes de persistir eventos.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que não confiar no tenant_id enviado no header ou payload da requisição se o cliente já passou pelo proxy reverso com autenticação válida?',
      anchors: {
        contextPain:
          'Se o tenant_id vier do client ou de um header que o usuário pode forjar, basta alterar um único número ou UUID para ler e sobrescrever faturas, clientes e dados sigilosos de concorrentes (IDOR/BOLA), gerando violação gravíssima de LGPD/GDPR e perda imediata de credibilidade.',
        decisionTradeoff:
          'Tratamos qualquer input vindo do client como potencialmente hostil. O tenant_id é resolvido exclusivamente pelo servidor a partir do token de sessão assinado e injetado diretamente nas cláusulas WHERE do repositório ou via Row-Level Security (RLS) no banco.',
        mitigationOps:
          'Adotamos testes de integração adversariais automatizados que simulam requisições autenticadas do Usuário A tentando acessar entidades pertencentes ao Usuário B, garantindo falha 403/404 no pipeline de CI.',
      },
      pitfallToAvoid:
        'Jamais confie em dados de escopo enviados pelo cliente (body, query ou custom headers manipuláveis) para operações de banco; a autorização deve ser resolvida a partir da identidade autenticada do servidor.',
    },
  },
  {
    id: 'applied-ai-production',
    order: 7,
    title: 'IA Aplicada em Produção',
    shortTitle: 'IA em Produção',
    subtitle: 'Separação Determinístico vs Probabilístico, FinOps de Tokens, RAG Pragmático, Guardrails e Evals',
    estimatedMinutes: 18,
    mentalMap:
      'Sistemas com LLM em produção operam em duas camadas estritas: o cérebro probabilístico (linguagem natural, síntese, inferência semântica) e o trilho determinístico (regras fiscais, transações financeiras, permissões e esquemas de dados). A eficiência financeira (FinOps) exige funis em cascata: validações de código e modelos locais/leves antes de invocar modelos Frontier caros. O RAG sênior prioriza chunking semântico estruturado e busca híbrida com citação direta. E o ciclo de vida não avança sem Evals (Golden Datasets) para barrar regressões silenciosas de prompts.',
    productionPain:
      'A conta de API de inteligência artificial salta de $200 para $15.000 em um mês porque cada interação ingere milhares de tokens sem cache nem triagem preliminar. Em paralelo, o modelo alucina números em um cálculo de desconto e a equipe tem medo de atualizar o prompt base porque pequenas alterações quebram fluxos antigos sem que ninguém perceba.',
    aiEraShift:
      'Construir um protótipo com chamada de LLM é trivial e acessível a qualquer júnior em um fim de semana. O trabalho sênior consiste em desenhar a arquitetura de contenção: estruturar saídas com JSON Schema rigoroso, implementar roteamento inteligente de modelos por complexidade, garantir isolamento de contexto e criar esteiras de regressão contínua com avaliações automatizadas (Evals).',
    stopCondition: {
      mustMaster: [
        'Isolar rigorosamente código determinístico (cálculos, validação) de passos probabilísticos (LLMs).',
        'Desenhar arquitetura de Funil de Custo / FinOps (cache semântico, filtros léxicos e roteamento leve -> frontier).',
        'Estruturar RAG com chunking consciente de contexto, busca híbrida (BM25 + vetores) e citações rastreáveis.',
        'Garantir extração confiável com Structured Outputs (JSON Schema nativo) e sanitização de Prompt Injection.',
        'Estabelecer suíte de Evals com Golden Dataset representativo para testar prompts e modelos antes do deploy.',
      ],
      rabbitHoleTraps: [
        'Usar LLM como calculadora ou validador de integridade referencial de banco de dados relacional.',
        'Adotar frameworks de orquestração de agentes excessivamente complexos quando uma cadeia simples de 2 passos resolve o problema.',
        'Fazer benchmark manual e subjetivo no playground em vez de rodar um script de Evals com métricas objetivas.',
      ],
    },
    scenarios: [
      {
        id: 'm7-s1',
        title: 'Explosão de Custos e Latência por Despejo de Contexto Bruto',
        context:
          'Para responder dúvidas sobre o manual de operações da empresa, a equipe injetou 10.000 documentos inteiros diretamente no prompt de um modelo Frontier a cada pergunta, aproveitando a janela de contexto de 1M de tokens. A fatura mensal ultrapassou $10.000 e cada resposta leva 28 segundos para carregar.',
        options: [
          {
            id: 'A',
            label:
              'Implementar um funil progressivo: pré-filtragem por metadados, busca híbrida (BM25 + embeddings) recuperando os top-k trechos relevantes e injetando apenas esse contexto conciso.',
          },
          {
            id: 'B',
            label:
              'Comprimir todos os 10.000 documentos com gzip e mandar o base64 compactado dentro do prompt do modelo Frontier para reduzir o número de caracteres.',
          },
          {
            id: 'C',
            label:
              'Substituir o modelo Frontier por um modelo open-source minúsculo de 1B de parâmetros rodando na CPU da máquina web com todos os documentos no prompt.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'LLMs não processam gzip diretamente sem alucinação e modelos minúsculos não têm capacidade de atenção para 10.000 documentos ao mesmo tempo; além disso, o efeito "lost in the middle" degrada a precisão.',
        seniorComposition:
          'FinOps e escalabilidade em IA exigem um pipeline RAG com funil inteligente: indexação estruturada, busca híbrida (recuperação léxica precisa + similaridade semântica de embeddings) e injeção cirúrgica de apenas 3 a 5 chunks relevantes com referências de citação.',
      },
      {
        id: 'm7-s2',
        title: 'Alucinação em Cálculos Fiscais e Regras de Negócio Críticas',
        context:
          'Um assistente de compras foi instruído via prompt em linguagem natural a "calcular o desconto de 7.5% sobre pedidos corporativos, somar o frete por região e aprovar pedidos abaixo de R$ 5.000". Em produção, o modelo arredondou contas incorretamente e aprovou pedidos de R$ 50.000 para clientes sem limite.',
        options: [
          {
            id: 'A',
            label:
              'Aumentar o prompt pedindo ao modelo para "pensar passo a passo (Chain of Thought)" e jurar que checou os cálculos matemáticos antes de emitir o veredito.',
          },
          {
            id: 'B',
            label:
              'Restringir a LLM estritamente à extração de intenções e entidades via Structured Output (JSON Schema), delegando o cálculo matemático e a regra de aprovação para código determinístico.',
          },
          {
            id: 'C',
            label:
              'Fazer 3 chamadas concorrentes ao modelo em paralelo e aplicar uma média aritmética simples nos valores de desconto sugeridos para amortecer o erro.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Modelos probabilísticos não são calculadoras e prompts apelativos ("pense com cuidado") continuam sujeitos a variações estocásticas inaceitáveis para transações financeiras e conformidade fiscal.',
        seniorComposition:
          'A regra sênior é a separação de responsabilidades: use o motor probabilístico para entender linguagem natural e extrair parâmetros em schema tipado e validado; use a linguagem de programação tradicional para executar a aritmética e a tomada de decisão de negócio com precisão determinística.',
      },
      {
        id: 'm7-s3',
        title: 'Regressão Silenciosa de Prompts e Modelos por Ausência de Evals',
        context:
          'Um desenvolvedor refinou o prompt do chatbot de suporte para soar "mais empático" e testou 4 perguntas no playground com sucesso. Após o deploy, a taxa de sucesso no preenchimento de chamados técnicos caiu 40%, pois o novo prompt parou de exigir o número de série do cliente sem que ninguém notasse de imediato.',
        options: [
          {
            id: 'A',
            label:
              'Publicar novos prompts gradualmente para 5% dos usuários finais e observar manualmente os tickets que caem no suporte humano.',
          },
          {
            id: 'B',
            label:
              'Congelar permanentemente os prompts e modelos, proibindo qualquer atualização futura no sistema para evitar qualquer risco de mudança.',
          },
          {
            id: 'C',
            label:
              'Construir um Golden Dataset com casos reais e cenários de borda, rodando uma suíte de Evals automatizada no CI para medir acurácia e adesão ao schema antes de aprovar o deploy.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Testar no playground ou em pequenos grupos sem métricas objetivas é pura loteria; e congelar prompts impede a evolução da empresa e a redução de custos com modelos mais modernos.',
        seniorComposition:
          'Prompts e modelos devem ser tratados como código compilado: mudanças exigem testes de regressão automatizados (Evals) contra um dataset de referência (Golden Dataset), medindo acurácia semântica, integridade de schema e taxas de recusa antes de qualquer liberação para produção.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que gastar tempo construindo um pipeline RAG com busca híbrida se a nova janela de contexto de 1 milhão de tokens permite jogar todos os manuais da empresa direto no prompt?',
      anchors: {
        contextPain:
          'Injetar centenas de milhares de tokens por chamada explode a latência da requisição para dezenas de segundos e gera uma fatura astronômica na API. Além disso, o fenômeno "lost in the middle" faz o modelo perder atenção e alucinar quando a informação crucial está soterrada em um contexto massivo.',
        decisionTradeoff:
          'Investimos em um pipeline de indexação com chunking semântico e busca híbrida (BM25 + vetorial). Injetamos no prompt apenas os top-k fragmentos mais relevantes com metadados e links de citação, reduzindo a conta em até 90% e entregando respostas em menos de 2 segundos.',
        mitigationOps:
          'Monitoramos o custo médio por requisição e a latência p95 no APM, complementados por Golden Evals contínuos que garantem que as citações recuperadas contêm as respostas factuais esperadas.',
      },
      pitfallToAvoid:
        'Nunca confie em cálculos matemáticos ou regras de negócio críticas calculadas diretamente por LLM; use o modelo para extrair parâmetros estruturados e execute as regras em código determinístico.',
    },
  },
  {
    id: 'introvert-tech-leadership',
    order: 8,
    title: 'Liderança Técnica para Introvertidos',
    shortTitle: 'Liderança Técnica',
    subtitle: 'Alinhamento por Clareza Escrita (RFC/ADR), Reuniões Estruturadas, Comunicação de Incerteza e Âncoras de Carreira',
    estimatedMinutes: 16,
    mentalMap:
      'Liderança técnica sênior não exige ser o orador mais carismático ou barulhento da sala. A autoridade mais duradoura nasce da clareza assíncrona, da escuta analítica e da capacidade de estruturar decisões complexas no papel. Uma ADR (Architecture Decision Record) bem redigida alinha equipes inteiras antes de qualquer reunião. Em situações de incerteza, a postura de quem é sênior substitui o blefe pela formulação de hipóteses testáveis. E na gestão de expectativas, contratos prévios de escopo evitam o retrabalho crônico.',
    productionPain:
      'Projetos descarrilam porque decisões arquiteturais são tomadas em conversas informais de café ou reuniões caóticas onde vence quem fala mais alto, gerando retrabalho semanas depois. O engenheiro analítico se sente invisível, desgastado por debates vazios e sem conseguir demonstrar seu impacto real na organização.',
    aiEraShift:
      'Com o código bruto se tornando commodity gerada por IA em minutos, o verdadeiro gargalo da engenharia passa a ser a definição de problemas, o alinhamento de premissas entre stakeholders e a arbitragem sóbria de trade-offs técnicos e de negócio.',
    stopCondition: {
      mustMaster: [
        'Redigir RFCs e ADRs concisas de 1 página (Contexto -> Opções -> Trade-offs -> Decisão -> Consequências).',
        'Conduzir reuniões técnicas estruturadas com pré-leitura de 5 minutos e decisão explícita registrada.',
        'Expressar incerteza com postura sênior construtiva (Hipótese + Método de Validação + Prazo de Resposta).',
        'Negociar escopos vagos de stakeholders aplicando o Contrato de Clareza (Fronteiras, Exceções, Dados e Aceite).',
        'Apresentar realizações técnicas usando a estrutura das 3 Âncoras (Dor de Produção -> Decisão Técnica -> Impacto/Métrica).',
      ],
      rabbitHoleTraps: [
        'Acreditar que para liderar tecnicamente é necessário se forçar a agir como extrovertido e participar de jogos políticos.',
        'Escrever documentos arquiteturais gigantescos de 30 páginas que ninguém lê e que travam o avanço do time.',
        'Responder "não sei" de forma passiva e encolhida, sem oferecer um caminho lógico para investigar e resolver o problema.',
      ],
    },
    scenarios: [
      {
        id: 'm8-s1',
        title: 'Arbitragem de Disputa Técnica em Debate Desgastante',
        context:
          'Em uma reunião de alinhamento com 8 engenheiros, dois desenvolvedores passam 45 minutos discutindo fervorosamente sobre adotar gRPC ou REST para comunicação entre serviços internos. A conversa virou disputa de egos, ninguém chega a um consenso e a equipe está exausta.',
        options: [
          {
            id: 'A',
            label:
              'Interromper a discussão aumentando o tom de voz e afirmar que sua senioridade garante que a opção REST é a única viável para o time.',
          },
          {
            id: 'B',
            label:
              'Pausar o debate síncrono e canalizar a decisão para uma ADR curta de 1 página, comparando as duas opções sob critérios objetivos (latência, tooling, curva de aprendizado e suporte de clientes).',
          },
          {
            id: 'C',
            label:
              'Ficar em silêncio durante a reunião para evitar atrito e acatar a opção de quem insistir por mais tempo.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Tentar vencer no grito cria rancor e desengajamento no time, enquanto se omitir faz a equipe adotar soluções inadequadas por puro cansaço mental dos participantes.',
        seniorComposition:
          'O líder técnico sênior retira a discussão do calor emocional síncrono e a ancora em um artefato assíncrono sóbrio (ADR/RFC curta). Ao definir critérios de aceite e trade-offs explícitos no papel, o time foca em dados e restrições de negócio em vez de preferências pessoais.',
      },
      {
        id: 'm8-s2',
        title: 'Comunicação de Incerteza sob Pressão de Liderança',
        context:
          'Durante uma sabatina técnica com o CTO e o Principal Architect, você é questionado sobre detalhes internos de replicação do Raft em um banco que a empresa planeja adotar, mas você nunca operou essa tecnologia a fundo.',
        options: [
          {
            id: 'A',
            label:
              'Inventar termos técnicos avançados e fingir familiaridade operacional profunda para demonstrar autoconfiança inabalável.',
          },
          {
            id: 'B',
            label:
              'Dizer simplesmente "não sei" com postura derrotada e aguardar em silêncio o próximo questionamento.',
          },
          {
            id: 'C',
            label:
              'Assumir com tranquilidade a fronteira do conhecimento atual, correlacionar com fundamentos conhecidos de consenso distribuído e formular uma hipótese clara com plano rápido de validação.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Blefar na frente de engenheiros seniores é desastroso e destrói a confiança profissional em segundos; por outro lado, um "não sei" seco e passivo transmite falta de iniciativa analítica.',
        seniorComposition:
          'A resposta sênior estrutura a incerteza com clareza: "Não operei o motor de replicação dessa ferramenta específica em produção; com base nos princípios de consenso do Raft, minha hipótese é que o comportamento X se dá por Y. Posso validar isso em laboratório até amanhã e trazer o dado exato".',
      },
      {
        id: 'm8-s3',
        title: 'Blindagem de Escopo Diante de Demandas Vagas e Urgentes',
        context:
          'Um gerente de produto chega entusiasmado na segunda-feira dizendo: "A diretoria quer um painel executivo com IA preditiva pronto até sexta-feira para impressionar investidores". O time entra em pânico temendo trabalhar noites adentro em um escopo totalmente aberto.',
        options: [
          {
            id: 'A',
            label:
              'Aplicar o Contrato de Clareza em 4 fronteiras antes de codificar: definir o que entra e o que fica de fora no MVP, tratar exceções de negócio, validar dados reais disponíveis e estabelecer o critério exato de aceite.',
          },
          {
            id: 'B',
            label:
              'Começar a programar imediatamente em regime de urgência, tentando adivinhar as expectativas da diretoria ao longo do caminho.',
          },
          {
            id: 'C',
            label:
              'Recusar o pedido de forma ríspida, afirmando que prazos de menos de um mês violam as boas práticas de agilidade e engenharia.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Aceitar demandas vagas sem fronteiras garante retrabalho crônico e frustração de ambas as partes; e a recusa puramente reativa sem diálogo cria a imagem de engenharia burocrática e desconectada do negócio.',
        seniorComposition:
          'A liderança técnica acolhe a necessidade do negócio, mas impõe clareza analítica imediata: fatiar um MVP demonstrável, explicitar o que NÃO será feito nesta semana, validar se os dados existem e alinhar o critério exato de demonstração para sexta-feira, protegendo a equipe.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que formalizar uma ADR no repositório para decisões do dia a dia em vez de apenas alinhar rapidamente numa conversa informal de Slack ou numa call de 15 minutos?',
      anchors: {
        contextPain:
          'Alinhamentos informais de chat desaparecem no histórico em 48 horas. Meses depois, novos membros do time ou nós mesmos revertem a decisão sem entender o contexto e os trade-offs originais, reabrindo debates desgastantes do zero.',
        decisionTradeoff:
          'Investimos 20 minutos redigindo uma ADR de 1 página versionada no Git (Contexto, Trade-offs avaliados, Decisão e Consequências). Reduzimos o tempo gasto em reuniões síncronas e criamos um histórico institucional imutável que protege o código contra regressões conceituais.',
        mitigationOps:
          'Mantemos o template de ADR extremamente enxuto (máximo de 500 palavras) e revisamos o documento via Pull Request padrão, garantindo que o processo seja leve e integrado ao fluxo de engenharia.',
      },
      pitfallToAvoid:
        'Evite escrever documentos arquiteturais densos e prolixos que ninguém lê; o valor da liderança escrita está na objetividade e na clareza cristalina dos trade-offs assumidos.',
    },
  },
];
