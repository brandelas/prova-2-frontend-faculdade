# Arquitetura

Tudo o que aparece aqui existe no [docker-compose.yml](../docker-compose.yml), com o mesmo nome de container. Não há caixa que não esteja no compose.

## Containers, redes e portas

```mermaid
flowchart LR
    browser(["Navegador"])
    ia(["IA / harness MCP"])

    subgraph host["Host: portas publicadas"]
        p8080["8080 → 80<br/>(NGINX_PORT)"]
        p3003["3003 → 3003<br/>(MCP_PORT)"]
        p3002["3002 → 3000<br/>(GRAFANA_PORT)"]
        p15672["15672 → 15672<br/>(painel RabbitMQ)"]
        p5173["5173 → 5173<br/>(só profile dev)"]
    end

    subgraph semrede["Sem rede (network_mode: none)"]
        compiler["nodevitecompiler-container<br/>npm run build = tsc --noEmit + vite build<br/>roda uma vez e termina"]
    end

    subgraph edge["edge-network (fronteira)"]
        nginx["nginx-container<br/>estáticos + /api/ + /socket.io/"]
        hmr["nodevitehmr-container<br/>vite --host (profile dev)"]
    end

    subgraph bridges["Pontes: edge-network + data-network"]
        web["nodeweb-container<br/>_web.js → Controllers<br/>:3000 (/metrics interno)"]
        ws["nodewebsocket-container<br/>_websocket.js → Events<br/>:3001 (/metrics interno)"]
        mcp["nodemcp-container<br/>_mcp.js → Tools<br/>:3003/mcp"]
        grafana["grafana-container<br/>painel provisionado"]
    end

    subgraph data["data-network (dados: sem portas publicadas)"]
        cmd["nodecommand-container<br/>_command.js → Commands<br/>(profile command, docker compose run)"]
        wsync["nodeworkersyncelastic-container<br/>_worker.js --queue=sync-elastic → SyncElasticJob"]
        wsave["nodeworkersavemessage-container<br/>_worker.js --queue=save-message → SaveMessageJob"]
        pg[("postgres-container<br/>postgres_host:5432")]
        rabbit[("rabbitmq-container<br/>rabbitmq_host:5672")]
        es[("elasticsearch-container<br/>elasticsearch_host:9200")]
        redis[("redis-container<br/>redis_host:6379")]
        prom["prometheus-container<br/>scrape a cada 5 s"]
    end

    browser --> p8080 --> nginx
    browser --> p3002 --> grafana
    browser --> p15672 --> rabbit
    browser -. dev .-> p5173 --> hmr
    ia --> p3003 --> mcp

    compiler == "escreve public-volume" ==> nginx
    nginx -- "/api/* (sem o prefixo)" --> web
    nginx -- "/socket.io/ (upgrade)" --> ws
    hmr -. "/api e /socket.io" .-> web
    hmr -.-> ws

    web --> pg
    web --> redis
    web --> es
    web -- "SyncElasticJob" --> rabbit
    ws --> pg
    ws -- "quem está online" --> redis
    ws -- "exchange chat + SaveMessageJob" --> rabbit
    mcp --> pg
    mcp --> redis
    mcp --> es
    cmd --> pg
    cmd --> redis
    cmd -- "reindex: um Job por usuário" --> rabbit
    rabbit -- "fila sync-elastic" --> wsync
    rabbit -- "fila save-message" --> wsave
    wsync --> pg
    wsync --> es
    wsave --> pg
    prom -- "GET /metrics" --> web
    prom -- "GET /metrics" --> ws
    grafana --> prom
```

| Container | edge-network | data-network | Porta publicada | Volume |
| --- | --- | --- | --- | --- |
| `nginx-container` | sim | não | `${NGINX_PORT:-8080}:80` | `public-volume` (somente leitura) |
| `nodevitecompiler-container` | não | não (`network_mode: none`) | não | `public-volume` (escreve) |
| `nodevitehmr-container` (profile `dev`) | sim | não | `${VITE_HMR_PORT:-5173}:5173` | `./resources` (código, só desenvolvimento) |
| `nodeweb-container` | sim | sim (ponte) | não (o Nginx repassa) | `storage-volume` (fotos) |
| `nodewebsocket-container` | sim | sim (ponte) | não (o Nginx repassa) | — |
| `nodemcp-container` | sim | sim (ponte) | `${MCP_PORT:-3003}:3003` | — |
| `nodecommand-container` (profile `command`) | não | sim | não | `storage-volume` |
| `nodeworkersyncelastic-container` | não | sim | não | — |
| `nodeworkersavemessage-container` | não | sim | não | — |
| `postgres-container` | não | sim | não | `postgres-volume` |
| `rabbitmq-container` | não | sim | só o painel `${RABBITMQ_PANEL_PORT:-15672}:15672` | `rabbitmq-volume` |
| `elasticsearch-container` | não | sim | não | `elastic-volume` |
| `redis-container` | não | sim | não | — (é cache, se refaz) |
| `prometheus-container` | não | sim | não | `prometheus-volume` |
| `grafana-container` | sim | sim (lê o Prometheus) | `${GRAFANA_PORT:-3002}:3000` | `grafana-volume` |

## Entrypoints e unidades de execução

Uma imagem Node só (`docker/node/Dockerfile`). Cada container tem um único `command:` e chama um entrypoint. O entrypoint usa um loader que varre a pasta das unidades, então uma unidade nova é só um arquivo novo. A regra de negócio fica em `app/Services`, e as unidades só chamam os Services.

| Entrypoint | Container | Unidade | Fábrica | Pasta (loader) |
| --- | --- | --- | --- | --- |
| `_web.js` | `nodeweb-container` | Controller (+ Middlewares) | `createController` | `app/Http/Controllers` (rotas em `routes/web.js`) |
| `_command.js` | `nodecommand-container` | Command: `migrate`, `seed`, `reindex` | `createCommand` | `app/Commands` (`loadCommands`) |
| `_worker.js --queue=x` | `nodeworkersyncelastic-container`, `nodeworkersavemessage-container` | Job: `SyncElasticJob`, `SaveMessageJob` | `createJob` | `app/Jobs` (`loadJobs`, só os Jobs da fila) |
| `_websocket.js` | `nodewebsocket-container` | Event: `chat:join`, `chat:message`, `chat:typing` | `createEvent` | `app/Events/Chat` (`loadEvents`) |
| `_mcp.js` | `nodemcp-container` | Tool: `buscar_usuarios`, `listar_cursos`, `ultimas_mensagens_da_sala` | `createTool` | `app/Tools` (`loadTools`) |

## Caminho de uma mensagem do chat

```mermaid
sequenceDiagram
    autonumber
    participant N as Navegador (V9)
    participant X as nginx-container
    participant W as nodewebsocket-container<br/>(SendMessageEvent)
    participant R as rabbitmq-container
    participant W2 as outro nodewebsocket<br/>(se houver réplica)
    participant K as nodeworkersavemessage-container
    participant P as postgres-container

    N->>X: /socket.io/ (handshake com o cookie auth_token)
    X->>W: upgrade para websocket
    W->>W: io.use: JWT do cookie → socket.data.userId
    N->>W: chat:join { courseId }
    W->>P: EnrollmentService.isEnrolled (N×N)
    W->>R: notify chat:presence (lista de online, guardada no Redis)
    W-->>N: ack { ok, histórico, online }
    N->>W: chat:message { courseId, content }
    W->>R: SaveMessageJob → fila durável save-message
    W->>R: notify → exchange fanout "chat"
    R->>W: fila dinâmica (exclusiva) deste servidor
    R->>W2: fila dinâmica do outro servidor
    W-->>N: io.to(course:id).emit chat:message (todos da sala)
    W2-->>N: clientes da mesma sala conectados nele
    R->>K: fila save-message
    K->>P: MessageService.save (INSERT messages)
```

O Event nunca grava no banco. A mensagem chega aos clientes pelo exchange fanout, porque cada servidor websocket tem a sua fila dinâmica ligada a ele. A gravação vai por outro caminho: a fila durável `save-message` e o worker. Se o worker estiver parado, a mensagem espera na fila e é gravada quando ele volta.

## Outros caminhos

- **Cadastro, edição ou exclusão de usuário:** o Controller grava no Postgres, invalida o cache `users` no Redis e despacha o `SyncElasticJob` (fila `sync-elastic`). O worker atualiza o índice `users` do Elasticsearch.
- **Listagens `GET /users` e `GET /courses`:** cache-aside no Redis, com header `X-Cache: HIT` ou `MISS`.
- **Métricas:** o Prometheus busca `/metrics` no `nodeweb` e no `nodewebsocket` pela data-network. O Grafana lê o Prometheus. Pelo navegador, `/api/metrics` dá 404 no Nginx.
