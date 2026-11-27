import type { FundamentalTopic } from './types';

export const FUNDAMENTAL_TOPICS: readonly FundamentalTopic[] = [
  {
    id: 'blocking-io-in-async',
    title: 'Operação Síncrona Bloqueante em Fluxo Assíncrono',
    axisId: 'concurrency_io',
    axisTitle: 'Concorrência, I/O e Bloqueio de Runtime',
    question:
      'Por que chamar uma função síncrona bloqueante dentro de um manipulador assíncrono derruba a vazão do serviço — e como isso se manifesta e se resolve em Node, .NET/C#, Python e Go?',
    metaphor:
      'O barista exclusivo de uma cafeteria sai do balcão para moer grãos manualmente a cada pedido, congelando a fila inteira de clientes.',
    technicalExplanation:
      'Em runtimes cooperativos ou baseados em pool, operações síncronas retêm a thread de despacho sem ceder controle ao scheduler. Sob alta concorrência, isso provoca starvation (esgotamento de workers ou congelamento do event loop), multiplicando a latência P99 e gerando cascata de timeouts antes de qualquer saturação de CPU.',
    tags: ['I/O', 'Event Loop', 'ThreadPool', 'Starvation', 'Async'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'Single-thread Event Loop gerenciado pelo libuv. O JavaScript executa em thread única; qualquer I/O síncrono (ex: fs.readFileSync) retém a thread principal, impedindo o processamento de novas conexões e timers.',
        failureSymptom:
          'Event Loop Lag dispara para centenas de milissegundos; requisições concorrentes sofrem timeout abrupto (504 Gateway Timeout) com CPU global aparente baixa.',
        idiomaticFix:
          'Usar APIs assíncronas nativas (fs.promises) ou descarregar I/O/CPU síncrono para worker_threads ou cluster.',
        codeSnippet: `// ❌ Problema: fs.readFileSync bloqueia a thread única do libuv
app.get('/config', async (req, res) => {
  const data = fs.readFileSync('/etc/app.json', 'utf-8'); // BLOQUEANTE
  return res.json(JSON.parse(data));
});

// ✅ Solução: I/O assíncrono não-bloqueante via fs.promises
app.get('/config', async (req, res) => {
  const data = await fs.promises.readFile('/etc/app.json', 'utf-8');
  return res.json(JSON.parse(data));
});`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'CLR ThreadPool com algoritmo Hill Climbing. Invocações síncronas bloqueantes (.Result, .Wait() ou Thread.Sleep) aprisionam threads do pool que deveriam atender novos despachos assíncronos.',
        failureSymptom:
          'ThreadPool Starvation: requisições entram em fila de espera porque o runtime só injeta novas threads a uma taxa lenta (~1-2 threads/500ms). Spikes massivos de latência e falhas de health check.',
        idiomaticFix:
          'Async/await ponta a ponta (File.ReadAllTextAsync) com repasse de CancellationToken. Nunca bloquear via .Result ou .GetAwaiter().GetResult().',
        codeSnippet: `// ❌ Problema: .Result bloqueia a worker thread do ThreadPool (Sync-over-Async)
[HttpGet("/config")]
public IActionResult GetConfig() {
    var json = _configService.FetchRemoteAsync().Result; // STARVATION
    return Ok(json);
}

// ✅ Solução: Async end-to-end com CancellationToken
[HttpGet("/config")]
public async Task<IActionResult> GetConfig(CancellationToken ct) {
    var json = await _configService.FetchRemoteAsync(ct);
    return Ok(json);
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'asyncio event loop executando em thread única sob o GIL (Global Interpreter Lock). Chamadas bloqueantes (requests.get, time.sleep) impedem o loop de despachar outras corrotinas prontas.',
        failureSymptom:
          'Todas as requisições concorrentes no mesmo processo ASGI (Uvicorn/FastAPI) ficam totalmente congeladas até o término da operação síncrona. Queda vertical de RPS.',
        idiomaticFix:
          'Utilizar clientes assíncronos nativos (HTTPX, aiofiles) ou descarregar para thread separada via asyncio.to_thread().',
        codeSnippet: `# ❌ Problema: requests.get bloqueia o event loop do asyncio
@app.get("/config")
async def get_config():
    resp = requests.get("https://api.internal/cfg") # BLOQUEANTE
    return resp.json()

# ✅ Solução: Cliente assíncrono com context manager
@app.get("/config")
async def get_config():
    async with httpx.AsyncClient() as client:
        resp = await client.get("https://api.internal/cfg")
        return resp.json()`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'Scheduler M:N (G goroutines sobre M OS threads em P processadores). Syscalls síncronas bloqueantes fazem o scheduler desacoplar a thread M do processador P (entersyscall), criando nova thread se necessário.',
        failureSymptom:
          'Goroutine leak: operações bloqueantes sem timeout ou canais sem buffer retêm goroutines indefinidamente, acumulando pilhas na memória e sobrecarregando o GC.',
        idiomaticFix:
          'Sempre utilizar context.WithTimeout em I/O de rede e dimensionar canais e worker pools com limites explícitos.',
        codeSnippet: `// ❌ Problema: I/O sem timeout ou contexto retém goroutines indefinidamente
func handleConfig(w http.ResponseWriter, r *http.Request) {
    resp, err := http.Get("https://api.internal/cfg") // SEM TIMEOUT / VAZAMENTO
    if err != nil { /* ... */ }
    defer resp.Body.Close()
}

// ✅ Solução: Context com timeout propagado e net/http Client configurado
func handleConfig(w http.ResponseWriter, r *http.Request) {
    ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
    defer cancel()
    req, _ := http.NewRequestWithContext(ctx, "GET", "https://api.internal/cfg", nil)
    resp, err := httpClient.Do(req)
    if err != nil { /* ... */ }
    defer resp.Body.Close()
}`,
      },
    },
  },
  {
    id: 'cpu-bound-offloading',
    title: 'Descarregamento de Tarefas CPU-Intensivas',
    axisId: 'concurrency_io',
    axisTitle: 'Concorrência, I/O e Bloqueio de Runtime',
    question:
      'Como processar tarefas pesadas de CPU (criptografia, hashing, compressão) sem sequestrar o throughput de I/O em Node, .NET, Python e Go?',
    metaphor:
      'Contratar uma transportadora especializada para carregar móveis pesados em vez de pedir ao atendente do caixa para fazer o frete.',
    technicalExplanation:
      'Tarefas computacionais densas requerem paralelismo real em múltiplos núcleos. Em arquiteturas baseadas em event loops, o processamento deve ser isolado em processos/workers separados; em runtimes multi-thread, deve-se isolar a computação em filas dedicadas para não drenar o pool de requisições de rede.',
    tags: ['CPU-Bound', 'Worker Threads', 'Multiprocessing', 'Paralelismo'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'Como o event loop roda em thread única, algoritmos de O(N^2) ou hashing bloqueiam o despacho de I/O de todas as outras conexões do processo.',
        failureSymptom:
          'Zero RPS de I/O enquanto o cálculo está rodando; conexões HTTP sofrem timeout de socket.',
        idiomaticFix:
          'Delegar a computação para worker_threads (ex: Piscina pool) ou subprocessos dedicados com IPC estruturado.',
        codeSnippet: `// ✅ Solução em Node: Piscina / worker_threads
import Piscina from 'piscina';

const workerPool = new Piscina({
  filename: new URL('./hashWorker.js', import.meta.url).href,
});

app.post('/hash', async (req, res) => {
  const result = await workerPool.run({ payload: req.body });
  return res.json({ result });
});`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'O CLR ThreadPool gerencia tanto workers de CPU quanto callbacks de I/O. Despejar centenas de tarefas longas de CPU satura as threads disponíveis.',
        failureSymptom:
          'Atraso na execução de continuations assíncronas de I/O devido a contenda no ThreadPool.',
        idiomaticFix:
          'Usar Task.Run para computação moderada, ou System.Threading.Channels com workers em background para limitar concorrência.',
        codeSnippet: `// ✅ Solução em .NET: Task.Run para offload ou Channel<T> limitado
[HttpPost("/hash")]
public async Task<IActionResult> HashPayload([FromBody] byte[] data) {
    // Descarrega CPU intensivo para worker thread sem bloquear request thread
    var hash = await Task.Run(() => ComputeArgon2Hash(data));
    return Ok(new { hash });
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'O GIL (Global Interpreter Lock) do CPython impede threads nativas de executarem bytecode Python simultaneamente em múltiplos cores.',
        failureSymptom:
          'Usar threading.Thread para CPU-bound em Python não traz ganho de velocidade e ainda degrada o event loop pelo overhead de context switch do GIL.',
        idiomaticFix:
          'Usar multiprocessing ou concurrent.futures.ProcessPoolExecutor para criar processos isolados com seu próprio interpretador e GIL.',
        codeSnippet: `# ✅ Solução em Python: ProcessPoolExecutor contorna o GIL
from concurrent.futures import ProcessPoolExecutor
import asyncio

process_pool = ProcessPoolExecutor(max_workers=4)

@app.post("/hash")
async def hash_payload(data: str):
    loop = asyncio.get_running_loop()
    # Executa em processo separado com GIL independente
    result = await loop.run_in_executor(process_pool, cpu_heavy_hash, data)
    return {"hash": result}`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'O runtime de Go multiplexa goroutines em GOMAXPROCS threads de SO. Loops fechados de CPU sem chamadas de função históricamente podiam atrasar preempção (mitigado na v1.14+ por preempção baseada em sinais).',
        failureSymptom:
          'Spawn indiscriminado de goroutines para tarefas de CPU pesadas causa contenda de cache e sobrecarga de context-switch.',
        idiomaticFix:
          'Criar um worker pool com número fixo de workers (limitado a runtime.NumCPU()) alimentado por um channel com buffer.',
        codeSnippet: `// ✅ Solução em Go: Worker pool limitado a runtime.NumCPU()
type Job struct { Data []byte; Resp chan []byte }

func startWorkers(jobs <-chan Job) {
    for i := 0; i < runtime.NumCPU(); i++ {
        go func() {
            for j := range jobs {
                j.Resp <- computeHeavyHash(j.Data)
            }
        }()
    }
}`,
      },
    },
  },
  {
    id: 'gc-pause-allocation-pressure',
    title: 'Pressão de Alocação e Pausas de Garbage Collection',
    axisId: 'memory_allocation_gc',
    axisTitle: 'Gestão de Memória, Alocações e GC',
    question:
      'O que causa picos imprevisíveis de latência (P99) por Garbage Collection sob alto tráfego — e como mitigar alocações efêmeras nas 4 linguagens?',
    metaphor:
      'Usar copos descartáveis em um festival e jogá-los no chão até que a equipe de limpeza precise pausar a música para varrer a pista.',
    technicalExplanation:
      'A criação maciça de objetos de curta duração no Heap eleva a taxa de alocação (MB/s), forçando ciclos frequentes de varredura e compactação de memória. Isso induz pausas stop-the-world ou contenda de CPU que afetam diretamente o percentil P99 de latência.',
    tags: ['Garbage Collector', 'Heap vs Stack', 'Buffer Pool', 'Zero-Allocation'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'V8 Garbage Collector geracional (Scavenge para Young Generation / Semi-spaces; Mark-Sweep & Compact para Old Generation). Alocações excessivas de strings e objetos JSON disparam coletas maiores.',
        failureSymptom:
          'Pausas de Scavenge frequentes degradam throughput; picos periódicos de 50-100ms no event loop durante Major GC.',
        idiomaticFix:
          'Reutilizar instâncias, evitar serializações redundantes e utilizar Buffer.allocUnsafe() / TypedArrays para buffers binários.',
        codeSnippet: `// ❌ Criação excessiva de pequenos objetos temporários
function processStream(chunks: Buffer[]) {
  return chunks.map(c => c.toString('utf-8')).join(''); // Muitas strings no Heap
}

// ✅ Solução: Buffer.concat ou streams sem instanciar strings intermediárias
function processStreamEfficient(chunks: Buffer[]): Buffer {
  return Buffer.concat(chunks);
}`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'CLR Generational GC (Gen 0, Gen 1, Gen 2 + Large Object Heap - LOH). Objetos com mais de 85KB vão para o LOH, cuja compactação é rara e onerosa.',
        failureSymptom:
          'Fragmentação do LOH e coletas Gen 2 (Full GC) causando congelamentos perceptíveis sob picos de requisições.',
        idiomaticFix:
          'Utilizar Span<T>, Memory<T>, ArrayPool<T>.Shared e ValueTask para código zero-allocation em caminhos críticos de I/O.',
        codeSnippet: `// ✅ Solução em .NET: ArrayPool e Span<T> para zero alocação
using System.Buffers;

public void ProcessPayload(ReadOnlySpan<byte> source) {
    byte[] rented = ArrayPool<byte>.Shared.Rent(source.Length);
    try {
        source.CopyTo(rented);
        // Processa buffer alugado sem sobrecarregar o GC Gen 0
    } finally {
        ArrayPool<byte>.Shared.Return(rented);
    }
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'Contagem de referências imediata complementada por um GC cíclico com 3 gerações (G0, G1, G2) para detectar ciclos de ponteiros.',
        failureSymptom:
          'Desalocação em cascata de estruturas aninhadas e varreduras do GC cíclico paralisando a execução de corrotinas.',
        idiomaticFix:
          'Evitar ciclos de referência (utilizando weakref se necessário), usar __slots__ em classes de dados de alto volume e gc.freeze() em workers pré-fork.',
        codeSnippet: `# ✅ Solução em Python: __slots__ reduz overhead de dict por instância
class TelemetryPoint:
    __slots__ = ('timestamp', 'metric_id', 'value')
    def __init__(self, ts: int, mid: int, val: float):
        self.timestamp = ts
        self.metric_id = mid
        self.value = val`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'Tricolor Concurrent Mark-Sweep Collector com foco em latência de pausa ultra-baixa (< 1ms). Escape analysis determina se valores vivem na stack ou no heap.',
        failureSymptom:
          'Alto GOGC trigger rate consome até 25% da CPU do processo em varredura contínua de ponteiros sob alta taxa de alocação.',
        idiomaticFix:
          'Projetar structs para manter valores na Stack, usar sync.Pool para buffers e reaproveitar slices com [:0].',
        codeSnippet: `// ✅ Solução em Go: sync.Pool para reciclagem de buffers
var bufPool = sync.Pool{
    New: func() any { return new(bytes.Buffer) },
}

func formatMessage(data []byte) []byte {
    buf := bufPool.Get().(*bytes.Buffer)
    buf.Reset()
    defer bufPool.Put(buf)
    
    buf.WriteString("PREFIX:")
    buf.Write(data)
    return append([]byte(nil), buf.Bytes()...)
}`,
      },
    },
  },
  {
    id: 'race-conditions-and-shared-state',
    title: 'Controle de Concorrência e Estado Compartilhado',
    axisId: 'concurrency_io',
    axisTitle: 'Concorrência, I/O e Bloqueio de Runtime',
    question:
      'Como sincronizar mutações em estado compartilhado em memória sem causar deadlocks ou contenção excessiva nas 4 linguagens?',
    metaphor:
      'Uma única caneta para assinar o livro de atas: quem chega primeiro assina, enquanto os demais aguardam ordenadamente na fila.',
    technicalExplanation:
      'O acesso concorrente desprotegido a estruturas compartilhadas resulta em data races e corrupção de memória. Runtimes oferecem primitivas de memória compartilhada (Mutex, Interlocked, Semáforos) ou paradigmas de passagem de mensagens (Canais / Atores), com custos distintos de troca de contexto e contenção.',
    tags: ['Mutex', 'Race Conditions', 'Channels', 'CSP', 'Atomics'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'Operações síncronas em JavaScript são atômicas na mesma tick do event loop. Contudo, entre múltiplos awaits de uma mesma função assíncrona, outras requisições intercalam e podem mutar o estado intermediário.',
        failureSymptom:
          'Check-then-act bugs e race conditions lógicas entre chamadas assíncronas no mesmo processo.',
        idiomaticFix:
          'Encapsular mutações críticas em operações síncronas atômicas ou usar semáforos/mutex assíncronos (ex: async-mutex) para seções críticas com await.',
        codeSnippet: `// ✅ Mutex assíncrono para proteger seção crítica com await
import { Mutex } from 'async-mutex';
const mutex = new Mutex();

async function incrementBalance(userId: string, amount: number) {
  const release = await mutex.acquire();
  try {
    const current = await db.getBalance(userId);
    await db.setBalance(userId, current + amount);
  } finally {
    release();
  }
}`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'Threads do SO acessam a mesma memória. O lock tradicional (Monitor) bloqueia threads de forma síncrona e NÃO pode conter await dentro de seu bloco.',
        failureSymptom:
          'Data race se acessado sem sincronização; exceção de compilação/execução ao usar lock com await.',
        idiomaticFix:
          'Usar SemaphoreSlim(1, 1) para exclusão mútua assíncrona ou primitivas Interlocked para contadores numéricos atômicos.',
        codeSnippet: `// ✅ Exclusão mútua assíncrona com SemaphoreSlim
private readonly SemaphoreSlim _gate = new(1, 1);

public async Task UpdateSharedStateAsync(CancellationToken ct) {
    await _gate.WaitAsync(ct);
    try {
        await PersistStateAsync(ct);
    } finally {
        _gate.Release();
    }
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'No asyncio, corrotinas cedem execução apenas em instruções yield/await. Mas em pontos de suspensão (await), o estado pode ser alterado por outra corrotina.',
        failureSymptom:
          'Condição de corrida lógica quando duas corrotinas lêem o mesmo valor, executam um await de rede e depois gravam o resultado desatualizado.',
        idiomaticFix:
          'Usar asyncio.Lock() para garantir que apenas uma corrotina execute a sequência de awaits.',
        codeSnippet: `# ✅ asyncio.Lock protegendo seção crítica com múltiplos awaits
import asyncio

lock = asyncio.Lock()

async def safe_transfer(account_id: str, delta: float):
    async with lock:
        balance = await fetch_balance(account_id)
        await write_balance(account_id, balance + delta)`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'Goroutines compartilham o espaço de endereçamento. Go adota o lema: "Do not communicate by sharing memory; instead, share memory by communicating".',
        failureSymptom:
          'Data race detectável pelo race detector (go test -race); corrupção de slices e maps concorrentes gerando fatal error: concurrent map writes.',
        idiomaticFix:
          'Usar sync.Mutex / sync.RWMutex para estruturas compartilhadas ou canais (chan) para transferir a posse exclusiva dos dados.',
        codeSnippet: `// ✅ sync.RWMutex para múltiplas leituras e escrita exclusiva
type SafeCounter struct {
    mu sync.RWMutex
    counters map[string]int
}

func (c *SafeCounter) Inc(key string) {
    c.mu.Lock()
    defer c.mu.Unlock()
    c.counters[key]++
}

func (c *SafeCounter) Value(key string) int {
    c.mu.RLock()
    defer c.mu.RUnlock()
    return c.counters[key]
}`,
      },
    },
  },
  {
    id: 'cancellation-timeouts-propagation',
    title: 'Propagação de Cancelamento e Timeouts em Cascata',
    axisId: 'lifecycle_cancellation',
    axisTitle: 'Ciclo de Vida, Timeouts e Cancelamento',
    question:
      'Quando o cliente aborta uma conexão HTTP, como propagar o cancelamento para queries de banco e microserviços downstream em Node, .NET, Python e Go?',
    metaphor:
      'O cliente cancela a reserva no restaurante e o garçom corre imediatamente à cozinha para avisar o chef antes de começar a assar o prato.',
    technicalExplanation:
      'Sem propagação de cancelamento, o backend continua executando queries pesadas e chamadas remotas para requisições cujos clientes já desconectaram. Padrões cooperativos de cancelamento interrompem a árvore de execução na origem, liberando conexões de pool e CPU.',
    tags: ['Cancellation', 'AbortController', 'CancellationToken', 'Context'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'Utiliza o padrão W3C AbortController e AbortSignal, integrado nativamente às APIs fetch, streams e drivers modernos de banco (pg, prisma).',
        failureSymptom:
          'Queries de banco continuam rodando por segundos mesmo após o cliente fechar a aba do navegador.',
        idiomaticFix:
          'Capturar o sinal req.signal (ou req.socket.on("close")) e repassá-lo como { signal } para fetch e chamadas de banco.',
        codeSnippet: `// ✅ Repasse de AbortSignal no Node.js / Express / Fastify
app.get('/search', async (req, res) => {
  const ac = new AbortController();
  req.on('close', () => ac.abort());

  const data = await fetch('https://search.internal/query', {
    signal: ac.signal,
  });
  return res.json(await data.json());
});`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'CancellationToken struct propagado cooperativamente por toda a stack assíncrona do ASP.NET Core via HttpContext.RequestAborted.',
        failureSymptom:
          'Trabalho inútil em background se o método de action ignorar o parâmetro CancellationToken recebido do framework.',
        idiomaticFix:
          'Injetar CancellationToken na action e repassá-lo a todas as chamadas async de EF Core, HttpClient e I/O.',
        codeSnippet: `// ✅ Repasse de CancellationToken no ASP.NET Core
[HttpGet("/search")]
public async Task<IActionResult> Search([FromQuery] string q, CancellationToken ct) {
    var results = await _dbContext.Products
        .Where(p => p.Name.Contains(q))
        .ToListAsync(ct); // Cancela a query no banco se o cliente desconectar
    return Ok(results);
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'No asyncio, tarefas canceladas recebem a injeção de uma exceção asyncio.CancelledError no ponto de suspensão (await).',
        failureSymptom:
          'Capturar except Exception indiscriminadamente pode silenciar CancelledError, impedindo o teardown correto da corrotina.',
        idiomaticFix:
          'Nunca silenciar CancelledError; usar asyncio.timeout() ou shields para operações críticas de limpeza.',
        codeSnippet: `# ✅ Tratamento idiomático com asyncio.timeout
import asyncio

@app.get("/search")
async def search(query: str):
    try:
        async with asyncio.timeout(2.5): # Timeout estrito
            return await fetch_downstream(query)
    except TimeoutError:
        raise HTTPException(status_code=504, detail="Upstream timeout")`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'O pacote context transporta prazos (Deadlines), sinais de cancelamento e valores de escopo através de chamadas de API e fronteiras de goroutines.',
        failureSymptom:
          'Goroutines continuam processando após o término do request HTTP se r.Context() não for repassado para chamadas subsequentes.',
        idiomaticFix:
          'Repassar r.Context() para DB queries e http.NewRequestWithContext, além de checar ctx.Done() em loops longos.',
        codeSnippet: `// ✅ Uso idiomático de context.Context em Go
func handleSearch(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context() // Cancelado automaticamente se o cliente desconectar
    
    rows, err := db.QueryContext(ctx, "SELECT id, name FROM items WHERE q = $1", query)
    if err != nil {
        if errors.Is(err, context.Canceled) {
            return // Cliente cancelou, sem log de erro crítico
        }
        http.Error(w, err.Error(), 500)
        return
    }
    defer rows.Close()
}`,
      },
    },
  },
  {
    id: 'error-handling-panic-vs-exceptions',
    title: 'Modelos de Propagação de Erros e Resiliência',
    axisId: 'error_fault_tolerance',
    axisTitle: 'Tratamento de Erros e Resiliência',
    question:
      'Como a diferença entre Exceções (Node/.NET/Python) e Valores Explícitos/Panic (Go) molda o design de resiliência e a previsibilidade de falhas?',
    metaphor:
      'Um fusível elétrico que desarma a casa inteira (Exception/Panic não tratado) versus disjuntores setoriais independentes com aviso luminoso.',
    technicalExplanation:
      'Exceções criam fluxo de controle implícito que pode saltar múltiplos frames de pilha, exigindo captura atenta em fronteiras assíncronas para não derrubar o processo. Modelos de erro como valor tornam a possibilidade de falha explícita na assinatura da função, forçando o tratamento no ponto de chamada.',
    tags: ['Error Handling', 'Exceptions', 'Panic & Recover', 'UnhandledRejection'],
    stacks: {
      node: {
        stack: 'node',
        runtimeMechanism:
          'Erros assíncronos não capturados disparam o evento unhandledRejection ou uncaughtException, que em versões recentes do Node.js encerram o processo com exit code não-zero.',
        failureSymptom:
          'Crash total do processo Node sob uma falha em promise isolada ("UnhandledPromiseRejection").',
        idiomaticFix:
          'Garantir blocos try/catch ou .catch() em todas as fronteiras assíncronas e middlewares centrais de erro no Express/Fastify.',
        codeSnippet: `// ✅ Middleware de erro centralizado e captura em rotas async
app.get('/item/:id', async (req, res, next) => {
  try {
    const item = await findItemOrThrow(req.params.id);
    res.json(item);
  } catch (err) {
    next(err); // Encaminha para o middleware de erro sem derrubar o processo
  }
});`,
      },
      dotnet: {
        stack: 'dotnet',
        runtimeMechanism:
          'Exceções lançadas dentro de Tasks não observadas ficam armazenadas na Task e, se nunca acessadas, podem disparar TaskScheduler.UnobservedTaskException.',
        failureSymptom:
          'Exceções engolidas silenciosamente em chamadas async void ou falhas não tratadas causando 500 Internal Server Error não padronizados.',
        idiomaticFix:
          'Nunca usar async void (usar async Task), implementar IExceptionHandler global e usar Result Pattern (ex: FluentResults) para erros de domínio.',
        codeSnippet: `// ✅ Global Exception Handler no ASP.NET Core
public class GlobalExceptionHandler : IExceptionHandler {
    public async ValueTask<bool> TryHandleAsync(
        HttpContext ctx, Exception ex, CancellationToken ct) {
        ctx.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await ctx.Response.WriteAsJsonAsync(new { error = ex.Message }, ct);
        return true;
    }
}`,
      },
      python: {
        stack: 'python',
        runtimeMechanism:
          'No Python 3.11+, o asyncio suporta ExceptionGroup e TaskGroup, permitindo agregar múltiplas exceções concorrentes disparadas simultaneamente.',
        failureSymptom:
          'No asyncio.gather tradicional sem return_exceptions=True, a primeira falha cancela as demais sem esperar a finalização limpa.',
        idiomaticFix:
          'Usar asyncio.TaskGroup com blocos except* para tratamento concorrente estruturado de falhas.',
        codeSnippet: `# ✅ TaskGroup e ExceptionGroup no Python 3.11+
async def process_batch(items: list):
    try:
        async with asyncio.TaskGroup() as tg:
            for item in items:
                tg.create_task(process_single(item))
    except* DatabaseError as eg:
        logger.error(f"Erros de banco: {eg.exceptions}")`,
      },
      go: {
        stack: 'go',
        runtimeMechanism:
          'Go não possui exceções convencionais; erros são valores que implementam a interface error. Panic é reservado para falhas irrecuperáveis e interrompe a goroutine atual.',
        failureSymptom:
          'Um panic não recuperado dentro de uma goroutine secundária derruba o processo inteiro da aplicação Go.',
        idiomaticFix:
          'Tratamento explícito com if err != nil e uso de defer recover() em fronteiras de goroutines assíncronas / handlers HTTP.',
        codeSnippet: `// ✅ Panic recovery em fronteira de goroutine
func SafeGo(fn func()) {
    go func() {
        defer func() {
            if r := recover(); r != nil {
                log.Printf("[PANIC RECOVERED]: %v\nstack: %s", r, debug.Stack())
            }
        }()
        fn()
    }()
}`,
      },
    },
  },
] as const;
