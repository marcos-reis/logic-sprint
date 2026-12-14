import type { TrackModule } from './types';

export const TRACK_MODULES_PART_1: readonly TrackModule[] = [
  {
    id: 'boundaries-modeling',
    order: 1,
    title: 'Fronteiras & Modelagem de Sistemas',
    shortTitle: 'Fronteiras & Módulos',
    subtitle: 'Monólito modular, Bounded Contexts, contratos de API e acoplamento temporal sem microsserviços prematuros',
    estimatedMinutes: 10,
    mentalMap:
      'Sistemas escalam por limites claros de domínio, não por separação física de processos. Um Monólito Modular com Bounded Contexts bem isolados e banco compartilhado lógico (schemas separados) oferece 90% dos benefícios operacionais com 10% do custo de rede, latência e consistência de microsserviços.',
    productionPain:
      'Quebrar sistemas prematuramente cria um "monólito distribuído": latência em cascata por chamadas HTTP síncronas em cadeia, transações distribuídas impossíveis sem 2PC e deploys coordenados que travam a velocidade do time.',
    aiEraShift:
      'Com IA gerando código e endpoints em segundos, o gargalo não é mais escrever boilerplate, mas sim desenhar fronteiras de domínio estritas. Sem limites claros, LLMs amplificam acoplamento e geram um "big ball of mud" 10x mais rápido.',
    stopCondition: {
      mustMaster: [
        'Identificar Bounded Contexts e quando manter módulos dentro do mesmo runtime',
        'Projetar contratos de API retrocompatíveis (additive changes, versionamento sem quebra)',
        'Eliminar acoplamento temporal síncrono via eventos assíncronos ou cache local',
        'Isolar dados por schema/namespace para permitir extração futura sem refatoração de banco',
      ],
      rabbitHoleTraps: [
        'Implementar Sagas e Two-Phase Commit distribuído para fluxo que deveria ser uma transação local',
        'Adotar gRPC/Protobuf e Service Mesh antes de validar tráfego e fronteiras estáveis',
        'Fatiar sistema em dezenas de microsserviços com time de 3 a 5 engenheiros',
      ],
    },
    scenarios: [
      {
        id: 'm1-s1',
        title: 'Fatiamento Prematuro em Time Reduzido',
        context:
          'Time de 4 engenheiros em startup pré-product-market fit planeja lançar nova plataforma fatiada em 12 microsserviços para "já nascer escalável".',
        options: [
          {
            id: 'A',
            label:
              'Aprovar os 12 microsserviços e adicionar Kubernetes para orquestração automática desde o primeiro dia.',
          },
          {
            id: 'B',
            label:
              'Adotar Monólito Modular com Bounded Contexts bem definidos em módulos e schemas de banco isolados, mantendo deploy único e transações locais.',
          },
          {
            id: 'C',
            label:
              'Criar uma única API monolítica sem nenhuma separação interna de pastas ou módulos para entregar mais rápido.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Com 12 microsserviços e 4 desenvolvedores, o time gasta 70% do tempo gerenciando redes, deploys interdependentes, observabilidade distribuída e inconsistência eventual em vez de validar hipóteses de produto.',
        seniorComposition:
          'Monólito Modular com isolamento rígido de dependências entre pacotes/pastas e separação lógica no banco (schemas). Permite transações ACID locais e extração cirúrgica de serviços no futuro com esforço mínimo.',
      },
      {
        id: 'm1-s2',
        title: 'Tabelas Compartilhadas Entre Serviços Distintos',
        context:
          'O serviço de Faturamento precisa consultar dados de Clientes e acessa diretamente as tabelas do banco de dados do serviço de Usuários para evitar latência de rede.',
        options: [
          {
            id: 'A',
            label:
              'Manter a consulta direta no banco criando uma View SQL compartilhada entre os serviços.',
          },
          {
            id: 'B',
            label:
              'Configurar replicação contínua de banco para que Faturamento tenha uma cópia espelhada de todas as tabelas de Usuários.',
          },
          {
            id: 'C',
            label:
              'Expor contrato de API (ou eventos de domínio) no serviço de Usuários e encapsular o acesso aos dados, proibindo leitura direta no banco alheio.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Compartilhar tabelas cria acoplamento de schema invisível. Uma migration ou renomeação de coluna no serviço de Usuários derruba Faturamento silenciosamente em produção sem aviso de compilação.',
        seniorComposition:
          'Encapsulamento estrito de dados por domínio. Clientes consultam via API REST/gRPC com contrato versionado ou consomem eventos de domínio (`UserUpdated`) para manter projeção local somente-leitura dos campos necessários.',
      },
      {
        id: 'm1-s3',
        title: 'Evolução de Contrato Sem Quebrar Clientes Móveis',
        context:
          'A API pública de checkout precisa alterar a estrutura do objeto de endereço, mas versões legadas do app mobile continuam ativas em milhares de smartphones sem atualização imediata.',
        options: [
          {
            id: 'A',
            label:
              'Aplicar mudanças aditivas (campos novos opcionais) e manter suporte temporário aos campos legados via mapeador de compatibilidade.',
          },
          {
            id: 'B',
            label:
              'Alterar o payload da rota atual e responder com erro HTTP 426 (Upgrade Required) forçando o usuário a atualizar o app.',
          },
          {
            id: 'C',
            label:
              'Substituir imediatamente a rota `/v1/checkout` por `/v2/checkout` e desativar a v1 para evitar custos de manutenção dupla.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Apps mobile não atualizam em tempo real. Quebrar campos existentes ou desativar rotas bloqueia conversão de usuários antigos e gera pico de avaliações 1 estrela nas lojas de apps.',
        seniorComposition:
          'Princípio de Robustez (Tolerant Reader): contratos de API evoluem de forma aditiva. Campos novos entram como opcionais, campos antigos são marcados como deprecated com telemetria de uso e mantidos até o tráfego legado zerar.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que você insiste em manter essa funcionalidade no Monólito Modular em vez de extrair para um microsserviço dedicado agora?',
      anchors: {
        contextPain:
          'Hoje nosso time tem 5 pessoas e nosso gargalo operacional é velocidade de entrega e consistência de dados, não escala de CPU em módulos isolados.',
        decisionTradeoff:
          'Mantendo o monólito modular com fronteiras estritas de código e schema no DB, garantimos consistência transacional local (ACID) e zero overhead de rede ou deploy distribuído.',
        mitigationOps:
          'O módulo está completamente isolado atrás de interfaces de domínio claras; se atingir pico de carga desproporcional, podemos extraí-lo para um serviço independente em menos de duas sprints.',
      },
      pitfallToAvoid:
        'Não defenda monólito como "mais fácil de programar rápido de qualquer jeito" nem ataque microsserviços genericamente; foque em custo de coordenação de time e limites de domínio.',
    },
  },
  {
    id: 'data-consistency',
    order: 2,
    title: 'Dados, Banco & Consistência em Produção',
    shortTitle: 'Banco & Consistência',
    subtitle: 'Índices compostos, níveis de isolamento, concorrência atômica, problema N+1 e lag em Read Replicas',
    estimatedMinutes: 12,
    mentalMap:
      'Consistência e performance no banco nascem de entender como o motor de armazenamento trava registros e lê índices. A esmagadora maioria dos incidentes de banco decorre de queries sem índice cobrindo WHERE+ORDER BY, locks pessimistas longos ou leituras dessincronizadas em réplicas.',
    productionPain:
      'Double-spending por race conditions em saldos, queries que degradam de 10ms para 15s sob concorrência e usuários que salvam um registro e tomam 404 no redirect porque a réplica de leitura ainda não recebeu o WAL.',
    aiEraShift:
      'LLMs geram queries ORM elegantes com joins e filtros que passam em testes locais com 50 linhas, mas causam Full Table Scans, N+1 devastadores e deadlocks com milhões de registros em produção.',
    stopCondition: {
      mustMaster: [
        'Projetar índices compostos respeitando cardinalidade e ordem (igualdades primeiro, faixas depois, sort)',
        'Evitar race conditions com updates condicionais atômicos ou SELECT ... FOR UPDATE pontual',
        'Identificar e mitigar queries N+1 via eager loading / batch fetching (DataLoader)',
        'Tratar replication lag com estratégia "read-your-own-writes" direcionando ao Primary pós-escrita',
      ],
      rabbitHoleTraps: [
        'Adotar isolation level SERIALIZABLE em todo o banco para contornar falta de update condicional',
        'Migrar para banco NoSQL distribuído apenas por medo de modelagem relacional',
        'Criar índices para cada coluna individual achando que o otimizador fará bitmap merge eficiente',
      ],
    },
    scenarios: [
      {
        id: 'm2-s1',
        title: 'Race Condition em Débito de Carteira Digital',
        context:
          'Dois requests de saque simultâneos chegam para a mesma conta com R$ 100 de saldo. Ambas as threads leem saldo 100, validam no código e gravam novo saldo, gerando saldo negativo de R$ -100.',
        options: [
          {
            id: 'A',
            label:
              'Colocar um mutex em memória na aplicação Node.js para travar chamadas com o mesmo ID de usuário.',
          },
          {
            id: 'B',
            label:
              'Executar UPDATE atômico com verificação de saldo no WHERE (`UPDATE accounts SET balance = balance - :val WHERE id = :id AND balance >= :val`) checando linhas afetadas.',
          },
          {
            id: 'C',
            label:
              'Definir o nível de isolamento do banco como Read Uncommitted para que a segunda query veja o dado antes do commit.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Mutex em memória falha assim que há mais de 1 instância da aplicação (horizontal scaling). Ler no app e salvar depois (Read-Modify-Write) sem lock no banco é vulnerável a race conditions.',
        seniorComposition:
          'Update atômico com predicado (`WHERE balance >= :val`) ou transação curta com `SELECT ... FOR UPDATE`. A própria engine do banco serializa a alteração da linha sem necessidade de travas distribuídas complexas.',
      },
      {
        id: 'm2-s2',
        title: 'Listagem de Pedidos Travando com OFFSET Elevado',
        context:
          'Endpoint de listagem de pedidos faz `SELECT * FROM orders LIMIT 20 OFFSET 500000` e para cada pedido dispara uma query para carregar os itens, levando o tempo de resposta a 8 segundos.',
        options: [
          {
            id: 'A',
            label:
              'Trocar paginação baseada em OFFSET por Keyset/Cursor Pagination (`WHERE id > :lastId LIMIT 20`) e carregar itens em batch (`WHERE order_id IN (...)`).',
          },
          {
            id: 'B',
            label:
              'Aumentar a memória RAM do PostgreSQL e o parâmetro `work_mem` para que o OFFSET seja processado mais rápido em buffer.',
          },
          {
            id: 'C',
            label:
              'Criar um índice simples na coluna `items.order_id` e manter o loop de N+1 no ORM.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          '`OFFSET 500000` obriga o banco a escanear e descartar meio milhão de linhas a cada requisição. Somado a N queries sequenciais de itens, satura o pool de conexões.',
        seniorComposition:
          'Keyset Pagination (Cursor) usando índice na chave de ordenação + Eager loading / batch fetching (`IN (...)` ou join controlado) eliminando o problema N+1 com tempo de query constante O(1).',
      },
      {
        id: 'm2-s3',
        title: 'Erro 404 Imediato Após Cadastro de Pedido',
        context:
          'Usuário cria um pedido no app, recebe 201 Created e é redirecionado para `/orders/:id`. O endpoint de leitura bate na Read Replica com 200ms de lag de replicação e retorna 404.',
        options: [
          {
            id: 'A',
            label:
              'Desativar a Read Replica e direcionar 100% das leituras e escritas para a instância Primary.',
          },
          {
            id: 'B',
            label:
              'Adicionar um `sleep(500)` no frontend antes de fazer a requisição de busca do pedido.',
          },
          {
            id: 'C',
            label:
              'Implementar "Read-Your-Own-Writes": direcionar leituras do mesmo usuário para o Primary durante a janela de lag (ou ler do Primary logo após POST).',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Colocar sleep no frontend é gambiarra frágil que falha sob aumento de lag de rede. Desativar réplicas destrói a capacidade de escalar leituras do sistema.',
        seniorComposition:
          'Padrão Read-Your-Own-Writes (ou Sticky Sessions pós-escrita): marcações em cookie/token ou header direcionam leituras do usuário que acabou de escrever para a Primary durante a janela de replicação (ex: 2s), mantendo tráfego geral na réplica.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que não usamos SERIALIZABLE em todas as transações para garantir consistência total e esquecer race conditions?',
      anchors: {
        contextPain:
          'Em sistemas de alta concorrência, o isolamento SERIALIZABLE detecta conflitos via SSI e aborta transações agressivamente, disparando taxas altíssimas de rollback e retentativas.',
        decisionTradeoff:
          'Adotamos READ COMMITTED com updates atômicos com predicado (`WHERE condition`) e `SELECT ... FOR UPDATE` pontual em pontos críticos de negócio, garantindo consistência estrita apenas onde há contenda real.',
        mitigationOps:
          'Isolamos transações críticas para serem ultra-curtas (menos de 5ms), monitoramos métricas de lock contention/deadlocks no pg_stat_activity e mantemos retentativas automáticas nos workers.',
      },
      pitfallToAvoid:
        'Não diga apenas que SERIALIZABLE é "lento"; explique o mecanismo de conflitos de serialização (erros 40001 / serialization failure) e lock overhead sob concorrência.',
    },
  },
  {
    id: 'cache-concurrency',
    order: 3,
    title: 'Cache, Concorrência & Alta Vazão',
    shortTitle: 'Cache & Concorrência',
    subtitle: 'Cache-Aside, Thundering Herd, connection pooling com PgBouncer, backpressure e controle de concorrência',
    estimatedMinutes: 11,
    mentalMap:
      'Cache não é apenas um hashmap rápido: é um sistema distribuído de invalidação e proteção de recursos escassos. A regra de ouro é: cache protege o banco contra leituras quentes, mas o código precisa ser resiliente ao momento em que a chave expira.',
    productionPain:
      'Pico de tráfego derrubando banco após expiração simultânea de chave quente (Cache Stampede), esgotamento de conexões do PostgreSQL por containers efêmeros e chamadas externas estourando rate limits.',
    aiEraShift:
      'Código assíncrono gerado por IA abusa de `Promise.all` irrestrito contra APIs de terceiros e salva dados em cache com TTL fixo sem jitter, plantando bombas-relógio de Thundering Herd para os momentos de pico.',
    stopCondition: {
      mustMaster: [
        'Implementar Cache-Aside com TTL + Jitter aleatório para evitar expiração sincronizada',
        'Proteger chaves quentes com Mutex distribuído / Singleflight contra Thundering Herd',
        'Dimensionar Connection Pooling (PgBouncer) separando conexões de app de conexões de banco',
        'Aplicar Backpressure e paralelismo limitado (`p-limit` / worker pool) em tarefas assíncronas',
      ],
      rabbitHoleTraps: [
        'Implementar cache de segundo nível distribuído em memória local de instâncias sem sincronização',
        'Tentar consistência forte (Strict Consistency) entre Redis e PostgreSQL em cenários distribuídos',
        'Aumentar `max_connections` do PostgreSQL para 5000 em vez de instalar um connection pooler',
      ],
    },
    scenarios: [
      {
        id: 'm3-s1',
        title: 'Thundering Herd em Banner de Black Friday',
        context:
          'Uma chave de cache com os dados da vitrine principal expira exatamente às 00:00 da Black Friday com 15.000 requisições/segundo, disparando 15.000 queries idênticas e pesadas no banco ao mesmo tempo.',
        options: [
          {
            id: 'A',
            label:
              'Remover o TTL do cache e atualizar a chave manualmente apenas quando alguém fizer deploy.',
          },
          {
            id: 'B',
            label:
              'Aumentar o número de réplicas de leitura do banco para absorver as 15.000 queries simultâneas.',
          },
          {
            id: 'C',
            label:
              'Implementar Singleflight / Mutex de reconstrução de cache + Early Refresh / Probabilistic Expiration (XFetch) com Jitter no TTL.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Sem proteção contra Stampede, todas as threads descobrem o cache miss no mesmo milissegundo e bombardeiam o banco antes que a primeira termine de salvar o dado.',
        seniorComposition:
          'Singleflight/Mutex: apenas a primeira requisição que encontrou o cache miss recebe a trava para calcular e atualizar o valor; as demais aguardam ou recebem o valor antigo (stale-while-revalidate).',
      },
      {
        id: 'm3-s2',
        title: 'Saturação de Sockets em Sincronização em Lote',
        context:
          'Rotina de integração dispara `Promise.all(users.map(u => syncWithPartnerApi(u)))` com 10.000 usuários, gerando Socket Exhaustion no Node.js e erro HTTP 429 (Too Many Requests) no parceiro.',
        options: [
          {
            id: 'A',
            label:
              'Trocar o loop para chamadas sequenciais com `for (const u of users) await sync(u)` uma por uma.',
          },
          {
            id: 'B',
            label:
              'Limitar a concorrência com Worker Pool / `p-limit` (ex: 20 simultâneas) e implementar Rate Limiter com Exponential Backoff + Jitter.',
          },
          {
            id: 'C',
            label:
              'Aumentar o timeout do Axios para 60 segundos e desativar o keep-alive do agente HTTP.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Execução sequencial de 10.000 itens a 100ms levaria 16 minutos. `Promise.all` irrestrito esgota portas efêmeras TCP e derruba a cota de API do parceiro instantaneamente.',
        seniorComposition:
          'Concorrência controlada via fila em memória ou biblioteca de limite (`p-limit`) com janela deslizante (Sliding Window / Token Bucket) respeitando o SLA do provedor e tratando 429 com Backoff exponencial.',
      },
      {
        id: 'm3-s3',
        title: 'Esgotamento de max_connections no PostgreSQL',
        context:
          'Após escalar de 5 para 80 instâncias/containers durante campanha, a aplicação começa a lançar `FATAL: remaining connection slots are reserved for non-replication superuser connections`.',
        options: [
          {
            id: 'A',
            label:
              'Introduzir PgBouncer em modo Transaction Pooling entre a aplicação e o PostgreSQL, dimensionando o pool para a capacidade real de cores da CPU.',
          },
          {
            id: 'B',
            label:
              'Aumentar o `max_connections` do PostgreSQL de 100 para 2000 no arquivo `postgresql.conf`.',
          },
          {
            id: 'C',
            label:
              'Configurar a aplicação para abrir e fechar a conexão do banco manualmente dentro de cada função HTTP.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Cada conexão no PostgreSQL consome memória dedicada e overhead de troca de contexto no SO. Elevar `max_connections` para milhares degrada a performance da CPU e derruba a máquina por OOM.',
        seniorComposition:
          'Connection Pooler intermediário (PgBouncer) em Transaction Pooling. Centenas de instâncias efêmeras conectam no PgBouncer, que multiplexa o tráfego em um pool fixo e enxuto de conexões reais com o PostgreSQL (ex: 2x a 3x o número de vCPUs).',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que não simplesmente aumentar o TTL do cache para 24 horas para nunca mais ter problemas de lentidão no banco?',
      anchors: {
        contextPain:
          'Aumentar o TTL sem estratégia de invalidação consistente apenas troca o problema de carga por dados obsoletos (stale data) e inconsistências severas para os usuários.',
        decisionTradeoff:
          'Adotamos Cache-Aside com TTLs moderados (ex: 5-15 min) acrescidos de Jitter aleatório e invalidação orientada a eventos nas alterações de domínio.',
        mitigationOps:
          'Configuramos Singleflight/Mutex para evitar Stampede na expiração e mantemos métricas de Cache Hit Ratio e latência no Datadog/Prometheus para ajustar TTLs com base em tráfego real.',
      },
      pitfallToAvoid:
        'Não caia na armadilha de achar que cache substitui modelagem correta e índices de banco de dados; cache é otimização de leitura, não correção de query ruim.',
    },
  },
  {
    id: 'messaging-composition',
    order: 4,
    title: 'Mensageria & Composição de Padrões',
    shortTitle: 'Mensageria & Filas',
    subtitle: 'Filas vs. Event Streams, At-Least-Once, Idempotência, Transactional Outbox, Retries e DLQ',
    estimatedMinutes: 12,
    mentalMap:
      'Sistemas distribuídos assíncronos operam sob a garantia de At-Least-Once Delivery: mensagens PODEM e VÃO ser entregues mais de uma vez. A confiabilidade do sistema depende da composição conjunta de Transactional Outbox, Chave de Idempotência e Dead Letter Queue.',
    productionPain:
      'Duplicação de pagamentos e e-mails por falta de idempotência nos workers, mensagens perdidas quando o banco comita mas o broker falha (Dual Write), e workers travados em loop infinito por Poison Pills.',
    aiEraShift:
      'Adicionar uma fila ou tópico Kafka no código é trivial com IA, mas a IA raramente implementa o ecossistema defensivo completo (Outbox + Idempotency Key + DLQ com Jitter), criando falsas sensações de resiliência.',
    stopCondition: {
      mustMaster: [
        'Diferenciar casos de uso de Filas de Trabalho (SQS/RabbitMQ) vs. Event Streaming (Kafka)',
        'Garantir consistência na publicação via Transactional Outbox Pattern (eliminar Dual Write)',
        'Tornar consumidores 100% idempotentes usando Idempotency Key no banco de dados',
        'Configurar política de Retry com Exponential Backoff + Jitter e desvio para Dead Letter Queue (DLQ)',
      ],
      rabbitHoleTraps: [
        'Tentar forçar Exactly-Once Delivery por rede sem chave de idempotência na persistência',
        'Usar Kafka como fila de processamento pontual com milhares de tópicos efêmeros dinâmicos',
        'Manter retentativas infinitas e imediatas no worker sem backoff, gerando auto-ataque de DoS',
      ],
    },
    scenarios: [
      {
        id: 'm4-s1',
        title: 'Inconsistência de Dual Write em Cadastro de Pedidos',
        context:
          'O serviço salva o pedido no PostgreSQL e logo na linha seguinte publica um evento no SQS/RabbitMQ. Se o broker de mensageria oscila ou a rede cai antes do publish, o pedido existe no banco mas nunca é processado pelo estoque.',
        options: [
          {
            id: 'A',
            label:
              'Gravar o pedido e o evento na mesma transação ACID do banco usando Transactional Outbox Pattern, lendo e publicando via CDC (Debezium) ou Relay Worker assíncrono.',
          },
          {
            id: 'B',
            label:
              'Inverter a ordem: publicar primeiro na fila e só salvar no banco de dados se o broker responder com sucesso.',
          },
          {
            id: 'C',
            label:
              'Envolver a chamada do broker em um bloco `try/catch` com 10 retentativas síncronas antes de responder ao cliente.',
          },
        ],
        correctOptionId: 'A',
        whyNaiveBreaks:
          'Publicar antes do DB cometer falha se o banco der rollback (evento fantasma). Retentativas síncronas travam o request do cliente e não protegem se o processo morrer no meio da execução.',
        seniorComposition:
          'Transactional Outbox Pattern: o evento de domínio é inserido na tabela `outbox` dentro da mesma transação atômica do pedido. Um processo dedicado (Relay/CDC) lê a outbox e publica no broker com garantia de entrega.',
      },
      {
        id: 'm4-s2',
        title: 'Cobrança Duplicada por Falha Após Envio ao Gateway',
        context:
          'Worker drena mensagem de cobrança da fila, chama com sucesso a API do cartão de crédito, mas sofre timeout de rede ao enviar o ACK de volta para a fila. A fila reentrega a mensagem para outro worker que cobra o cliente novamente.',
        options: [
          {
            id: 'A',
            label:
              'Configurar a fila para operar em modo Auto-ACK imediato assim que a mensagem é retirada.',
          },
          {
            id: 'B',
            label:
              'Aumentar o Visibility Timeout da fila para 1 hora para evitar que a mensagem expire.',
          },
          {
            id: 'C',
            label:
              'Exigir Idempotency Key única (derivada do ID da transação) na chamada ao gateway e registrar o status processado no banco antes de concluir.',
          },
        ],
        correctOptionId: 'C',
        whyNaiveBreaks:
          'Em mensageria distribuída, At-Least-Once Delivery é o padrão. Auto-ACK perde mensagens se o worker crashar durante o processamento. Apenas idempotência no consumidor protege contra duplicidades.',
        seniorComposition:
          'Idempotency Key: o worker usa o ID único da mensagem/pedido para verificar se já foi processado e passa essa chave para APIs externas. Se receber mensagem duplicada, reconhece o evento sem reexecutar efeitos colaterais.',
      },
      {
        id: 'm4-s3',
        title: 'Spike de Mensagens Causando Rate Limit e Poison Pills',
        context:
          'Campanha de push notification injeta 500.000 mensagens na fila. 50 workers drenam na velocidade máxima e tomam HTTP 429 em cascata do provedor de Push, enquanto mensagens com payload corrompido travam os workers em loop.',
        options: [
          {
            id: 'A',
            label:
              'Desativar temporariamente o tratamento de erros para que mensagens com falha sejam descartadas silenciosamente da fila.',
          },
          {
            id: 'B',
            label:
              'Configurar Rate Limiter / Leaky Bucket nos workers, retentativas com Exponential Backoff + Jitter e encaminhamento de falhas persistentes para DLQ.',
          },
          {
            id: 'C',
            label:
              'Reduzir o número de workers para 1 para garantir que o envio seja estritamente sequencial.',
          },
        ],
        correctOptionId: 'B',
        whyNaiveBreaks:
          'Sem backoff com jitter, os workers entram em tempestade de retentativas (Thundering Herd) perpetuando o erro 429. Sem DLQ, payloads inválidos (Poison Pills) bloqueiam o processamento indefinidamente.',
        seniorComposition:
          'Controle de vazão (Rate Limiting) no pool de consumidores + Retries com Exponential Backoff e Jitter aleatório + Dead Letter Queue (DLQ) configurada para isolar mensagens venenosas após N tentativas com alertas no monitoramento.',
      },
    ],
    defense: {
      pressureQuestion:
        'Por que não podemos garantir Exactly-Once Delivery configurando o Kafka/SQS sem precisar de lógica de idempotência na aplicação?',
      anchors: {
        contextPain:
          'Na rede física de computadores, o teorema dos Dois Generais prova que a confirmação de entrega pode ser perdida mesmo que o processamento tenha ocorrido com sucesso.',
        decisionTradeoff:
          'Tratamos a mensageria como At-Least-Once por design e assumimos que mensagens repetidas chegarão; a responsabilidade de não duplicar efeitos de negócio é da aplicação consumidora via Idempotency Key.',
        mitigationOps:
          'Gravamos IDs de eventos processados em tabelas com chave primária única ou Redis com TTL, garantindo que execuções duplicadas sejam identificadas e descartadas como no-op de forma segura.',
      },
      pitfallToAvoid:
        'Não caia na ilusão do marketing de "Exactly-Once" de brokers; no mundo real de integrações externas e bancos heterogêneos, a idempotência do consumidor é inegociável.',
    },
  },
];
