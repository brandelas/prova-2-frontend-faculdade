# Prova 2 · Frontend · UNIFAAT 2026.2

## Grupo

Trabalho **individual** (grupo de 1 integrante, permitido pelo briefing).

| Integrante | Nome | RA | GitHub | O que fez |
| --- | --- | --- | --- | --- |
| 1 | Eloísa Brandão | 2325096 | https://github.com/brandelas | todo o projeto: API, entrypoints, Docker, frontend e documentação |

## Tema

Uma **faculdade**: cada pessoa tem endereços, se matricula em cursos e conversa no chat de cada curso em que está matriculada.

- Entidades: `User`, `Address`, `Course` (mais `Message`, do chat).
- Relação 1×N: `User` → `Address` (`addresses.user_id`).
- Relação N×N: `User` ↔ `Course`, pela tabela pivô `user_courses` (matrícula).
- Imagem: campo `picture` da entidade `User` (foto de perfil).

## Como rodar (do zero)

```sh
git clone https://github.com/brandelas/prova-2-frontend-faculdade.git
cd prova-2-frontend-faculdade
cp .env.example .env
docker compose up -d --build
docker compose run --rm nodecommand-container node _command.js migrate
docker compose run --rm nodecommand-container node _command.js seed
docker compose run --rm nodecommand-container node _command.js reindex
```

O `nodecommand-container` é efêmero (profile `command`): só existe enquanto o `docker compose run` roda. O `reindex` despacha um `SyncElasticJob` por usuário, e quem indexa é o worker; por isso a busca (V8) fica pronta alguns segundos depois.

O `docker compose up -d --build` também compila o frontend: o `nodevitecompiler-container` roda `tsc --noEmit` e `vite build`, grava o resultado no volume `public-volume` e termina. O Nginx só sobe depois que esse build termina com sucesso.

Variáveis do `.env` que **precisam ser preenchidas**: nenhuma. O `.env.example` já funciona como está. Para expor a máquina, troque as senhas e o `JWT_SECRET`.

## Endereços

| O que | URL |
| --- | --- |
| Aplicação (Nginx) | http://localhost:8080 |
| Servidor MCP (para a IA) | http://localhost:3003/mcp (`MCP_PORT`) |
| Grafana (painel provisionado) | http://localhost:3002 (usuário e senha: `GRAFANA_USER` / `GRAFANA_PASSWORD` do `.env`) |
| Painel do RabbitMQ | http://localhost:15672 (usuário e senha: `RABBITMQ_USER` / `RABBITMQ_PASSWORD` do `.env`) |

## Redes e portas

Duas redes, como na tabela 7.1 do briefing. O desenho completo está em [docs/arquitetura.md](docs/arquitetura.md).

- **`edge-network` (fronteira):** `nginx`, e as pontes `nodeweb`, `nodewebsocket`, `nodemcp` e `grafana`. O `nodevitehmr`, do profile `dev`, também fica aqui.
- **`data-network` (dados):** as mesmas pontes, mais `postgres`, `rabbitmq`, `elasticsearch`, `redis`, `prometheus`, os dois workers e o `nodecommand` (profile `command`).
- **Sem rede:** o `nodevitecompiler-container` (`network_mode: none`). Ele só escreve no `public-volume`.

Portas publicadas no host:

| Porta | Container | Por quê |
| --- | --- | --- |
| `8080` (`NGINX_PORT`) | `nginx-container` | a aplicação: estáticos, `/api/` e `/socket.io/` |
| `3003` (`MCP_PORT`) | `nodemcp-container` | a IA (harness) precisa alcançar o MCP |
| `3002` (`GRAFANA_PORT`) | `grafana-container` | o painel de observabilidade |
| `15672` (`RABBITMQ_PANEL_PORT`) | `rabbitmq-container` | **só o painel de gestão**, para conferir filas, o exchange `chat` e as filas dinâmicas. A porta AMQP 5672 não é publicada |
| `5173` (`VITE_HMR_PORT`) | `nodevitehmr-container` | só no profile `dev`; não sobe no `docker compose up` |

Postgres, Elasticsearch, Redis, Prometheus, `nodeweb` e `nodewebsocket` **não têm `ports:`**.

### Os 4 testes de rede

Saídas reais, coletadas com a stack no ar. No Linux e no Mac, o teste 2 é `nc -zv localhost 5432`. A imagem Node traz o `netcat` só para estes testes.

**1. `docker network inspect`:** os containers de cada rede batem com a tabela acima.

```sh
docker network inspect prova-2-frontend-faculdade_edge-network -f '{{range .Containers}}{{.Name}}{{"
"}}{{end}}'
docker network inspect prova-2-frontend-faculdade_data-network -f '{{range .Containers}}{{.Name}}{{"
"}}{{end}}'
```

```text
== edge-network
grafana-container
nginx-container
nodemcp-container
nodeweb-container
nodewebsocket-container
== data-network
elasticsearch-container
grafana-container
nodemcp-container
nodeweb-container
nodewebsocket-container
nodeworkersavemessage-container
nodeworkersyncelastic-container
postgres-container
prometheus-container
rabbitmq-container
redis-container
```

O prefixo `prova-2-frontend-faculdade-` e o sufixo `-1` foram tirados dos nomes. O `nodecommand-container` só aparece na `data-network` enquanto um `docker compose run` está rodando.

**2. Do host, as portas de dados são recusadas:**

```powershell
foreach ($p in 5432, 9200, 6379, 5672) { Test-NetConnection localhost -Port $p -InformationLevel Quiet }
```

```text
localhost:5432 -> recusado
localhost:9200 -> recusado
localhost:6379 -> recusado
localhost:5672 -> recusado
```

As portas 3000 (`nodeweb`), 3001 (`nodewebsocket`) e 9090 (`prometheus`) também são recusadas.

**3. De dentro do Nginx, a conexão falha.** O Nginx não está na `data-network`, então nem resolve os nomes:

```sh
docker compose exec nginx-container nc -zv -w 2 postgres_host 5432
```

```text
nc: bad address 'postgres_host'
nc: bad address 'redis_host'
nc: bad address 'elasticsearch_host'
nc: bad address 'rabbitmq_host'
```

**4. De dentro do `nodeweb`, conecta.** Ele é a ponte entre as duas redes:

```sh
docker compose exec nodeweb-container nc -zv -w 2 postgres_host 5432
```

```text
Connection to postgres_host (172.20.0.3) 5432 port [tcp/*] succeeded!
Connection to redis_host (172.20.0.5) 6379 port [tcp/*] succeeded!
Connection to elasticsearch_host (172.20.0.2) 9200 port [tcp/*] succeeded!
Connection to rabbitmq_host (172.20.0.4) 5672 port [tcp/*] succeeded!
```

## Usuário de teste

E-mail: `teste@faculdade.com` · Senha: `123456` (criado pelo `seed`, com a senha em bcrypt)

O `seed` também cria outras 11 pessoas, todas com a senha `123456` (por exemplo `ana@faculdade.com`). Para testar o chat em duas abas, entre com a `teste@` numa janela normal e com a `ana@` numa janela anônima. As duas estão matriculadas em Ciência da Computação.

## Como provar cada servidor

| Item | Comando ou clique | Resultado esperado |
| --- | --- | --- |
| Redes (fronteira e dados) | `docker network inspect prova-2-frontend-faculdade_edge-network` (e `_data-network`) | a lista de containers da seção [Redes e portas](#redes-e-portas) |
| Banco escondido | `nc -zv localhost 5432` (no Windows: `Test-NetConnection localhost -Port 5432`) | recusa |
| Nginx sem acesso aos dados | `docker compose exec nginx-container nc -zv -w 2 postgres_host 5432` | `bad address` |
| `nodeweb` como ponte | `docker compose exec nodeweb-container nc -zv -w 2 postgres_host 5432` | `succeeded` |
| Volume de estáticos | `docker compose down -v && docker compose up -d --build` e rodar de novo `migrate`, `seed` e `reindex` | o site volta sozinho, sem `public/` no host |
| Fila e worker | `docker compose logs nodeworkersyncelastic-container nodeworkersavemessage-container` | `SyncElasticJob OK` e `SaveMessageJob OK` ([Logs dos workers](#logs-dos-workers)) |
| Websocket | duas abas logadas (`teste@` e `ana@`) na sala Ciência da Computação, em `/chat` | mensagem, "digitando..." e lista de online nas duas ([print](#chat-em-tempo-real-websocket)) |
| Elasticsearch | tela `/search`, digitando `elisa` ou `brandao` | acha "Eloísa Brandão" (tolera erro e acento) |
| Cache Redis | `curl -i` na listagem duas vezes ([Cache Redis](#cache-redis-cache-aside)) | `X-Cache: MISS` e depois `HIT` |
| MCP | `curl` do `tools/list` ([Servidor MCP](#servidor-mcp)) | as 3 Tools |
| Observabilidade | http://localhost:3002, painel "Faculdade · API, cache e jobs" | gráficos com tráfego ([print](#observabilidade-prometheus-e-grafana)) |
| `/metrics` fechado | `curl -i http://localhost:8080/api/metrics` | `404` |

## Telas

| View | URL | O que faz |
| --- | --- | --- |
| V1 | `/login` | login e cadastro |
| V2 | `/users` | diretório de usuários paginado, com o selo HIT/MISS do cache |
| V3 | `/profile` | o próprio perfil (`GET /me`, `PUT /me`) |
| V4 | `/picture` | foto de perfil, com prévia e checagem da extensão |
| V5 | `/addresses` | CRUD dos próprios endereços (`/me/addresses`) |
| V6 | `/courses` | CRUD de cursos (`/courses`) |
| V7 | `/enrollment` | matrícula N×N com caixas de seleção (`/me/courses`) |
| V8 | `/search` | busca no Elasticsearch com debounce de 300 ms |
| V9 | `/chat` | chat em tempo real por curso (só as salas em que a pessoa está matriculada), com "digitando..." |

## API

O navegador chama `/api/...`. O Nginx remove o prefixo e repassa ao `nodeweb`. Tudo exige o cookie `auth_token`, exceto `POST /login` e `POST /users`.

| Método e rota | O que faz |
| --- | --- |
| `POST /login` | confere a senha (`bcrypt.compare`) e grava o JWT no cookie `auth_token` (`path=/`, `SameSite=Strict`, `max-age` igual à validade do JWT) |
| `POST /users` | cadastro público, senha em bcrypt |
| `GET /users?page=&limit=` | diretório paginado (`page`, `limit`, `total`, `next`, `data`), com cache Redis e header `X-Cache` |
| `GET`, `PUT`, `DELETE /me` | o próprio perfil; o id vem só do token |
| `POST`, `GET /me/picture` | envio (multipart, campo `picture`: jpg, jpeg, png, gif, webp) e leitura da foto |
| `GET`, `POST /me/addresses` · `GET`, `PUT`, `DELETE /me/addresses/:id` | endereços do usuário do token (1×N) |
| `GET /me/courses` · `POST /me/courses` `{ "courseIds": [1, 2] }` · `DELETE /me/courses/:id` | matrícula N×N: listar, associar e desassociar |
| `GET /courses?page=&limit=` · `GET`, `PUT`, `DELETE /courses/:id` · `POST /courses` | CRUD de cursos; a listagem tem cache Redis e header `X-Cache` |
| `GET /search/users?q=&page=&limit=` | busca no Elasticsearch (`multi_match` + `fuzziness`), formato paginado |

Exemplo com `curl`:

```sh
curl -c cookie.txt -X POST http://localhost:8080/api/login -d email=teste@faculdade.com -d password=123456
curl -b cookie.txt http://localhost:8080/api/me
curl -b cookie.txt "http://localhost:8080/api/users?page=1&limit=5"
```

## Chat em tempo real (websocket)

O chat roda no `nodewebsocket-container` (`_websocket.js`, Socket.IO na porta 3001, sem `ports:`). O navegador conecta em `/socket.io/` na mesma origem, e o Nginx faz o upgrade para websocket.

- **Autenticação no handshake:** um `io.use` lê o `auth_token` do cabeçalho `Cookie` e confere o JWT com o mesmo `TokenService` do `AuthMiddleware`. O id vai para `socket.data.userId`. Sem token, ou com token inválido ou expirado, a conexão é recusada com status 401, e a tela volta ao login.
- **Salas:** cada curso é uma sala (`course:<id>`). Só entra quem está matriculado (N×N).
- **Quem está online:** fica no Redis (`ChatPresenceService`), compartilhado entre todos os servidores websocket. Cada entrada, troca de sala ou queda de conexão manda a lista nova para a sala (`chat:presence`). Duas abas da mesma pessoa contam como uma pessoa só.

| Event (`app/Events/Chat/`) | Payload | O que faz |
| --- | --- | --- |
| `chat:join` (`JoinChatEvent`) | `{ courseId }` | confere a matrícula pelo `EnrollmentService.isEnrolled` e entra na sala. Todos da sala recebem a nova lista de quem está online (`chat:presence`), e quem entrou recebe no ack as últimas 50 mensagens |
| `chat:message` (`SendMessageEvent`) | `{ courseId, content }` | valida (1 a 1000 caracteres), despacha o `SaveMessageJob` e publica no exchange fanout |
| `chat:typing` (`TypingEvent`) | `{ courseId, isTyping }` | avisa a sala que alguém está digitando; nada é gravado |

Todo Event responde num ack `{ ok: true, data }` ou `{ ok: false, error }`. No frontend, os eventos são tipados por `ClientToServerEvents` e `ServerToClientEvents` (`resources/js/types/socket.ts`).

**Fluxo de uma mensagem:**

1. O navegador envia `chat:message`, que roda o `SendMessageEvent`.
2. O Event despacha o `SaveMessageJob` na fila durável `save-message`. O `nodeworkersavemessage-container` grava a mensagem no Postgres. O Event nunca grava no banco.
3. O Event publica no exchange fanout `chat`. Cada servidor websocket tem a sua fila dinâmica (exclusiva) ligada a esse exchange e entrega a mensagem com `io.to('course:<id>')`.

![Chat da sala Ciência da Computação: mensagem, resposta, "digitando..." e lista de online](docs/img/chat.jpg)

Com o fanout, dois servidores websocket entregam a mesma mensagem. Isso foi testado com `docker compose up -d --scale nodewebsocket-container=2`: uma usuária conectada no servidor 1 falou, a outra, conectada no servidor 2, recebeu. O painel do RabbitMQ mostrou duas filas `amq.gen-...` ligadas ao exchange `chat`.

## Servidor MCP

O `nodemcp-container` (`_mcp.js`) expõe as Tools de `app/Tools/` para uma IA, em http://localhost:3003/mcp (Streamable HTTP, sem sessão). É uma ponte, como na tabela de redes do briefing: a IA chega pela `edge-network` (porta publicada) e ele lê o Postgres, o Elasticsearch e o Redis pela `data-network`. Também roda em stdio: `docker compose exec -T nodemcp-container node _mcp.js --transport=stdio`.

| Tool | Argumentos (zod, todos com `.describe()`) | Chama | Quando não usar |
| --- | --- | --- | --- |
| `buscar_usuarios` | `texto`, `pagina`, `limite` | `UserIndexService.search` (Elasticsearch, com fuzziness) | para cursos ou para o chat |
| `listar_cursos` | `pagina`, `limite` | `CourseService.list` (passa pelo cache Redis) | para pessoas ou para o chat |
| `ultimas_mensagens_da_sala` | `curso_id`, `limite` | `CourseService.findById` e `MessageService.latest` | quando ainda não se sabe o id do curso (use `listar_cursos` antes) |

A `createTool` recusa a Tool que tiver nome fora de `snake_case`, descrição sem "quando não usar" ou argumento sem `.describe()`. O SDK valida os argumentos pelo zod: `texto` vazio ou `limite` 500 voltam como erro para a IA. Nenhuma Tool devolve senha.

**Prova com curl:**

```sh
# tools/list
curl -s http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# tools/call: busca tolerante a erro ("jualiana" acha "Juliana Ribeiro")
curl -s http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_usuarios","arguments":{"texto":"jualiana"}}}'

# tools/call: o que a turma de Ciência da Computação (curso 2) conversou
curl -s http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"ultimas_mensagens_da_sala","arguments":{"curso_id":2,"limite":5}}}'
```

Resultado, resumido:

```text
tools/list → 3 Tools
  - ultimas_mensagens_da_sala  args: curso_id* (Id do curso (a sala). Descubra com listar_cursos.), limite
  - listar_cursos              args: pagina, limite
  - buscar_usuarios            args: texto* (Nome, parte do nome ou e-mail da pessoa procurada...), pagina, limite

tools/call buscar_usuarios {"texto":"jualiana"}
  {"page":1,"limit":10,"total":1,"next":null,"data":[{"id":10,"name":"Juliana Ribeiro","email":"juliana@faculdade.com","score":3.94}]}

tools/call ultimas_mensagens_da_sala {"curso_id":999}
  isError: true → "Curso não encontrado"
```

**Ligando numa IA (Claude Code):**

```sh
claude mcp add --transport http faculdade http://localhost:3003/mcp
```

No `/mcp` do Claude Code, o servidor `faculdade` aparece como connected, com as 3 Tools.

**Pergunta à IA (conversa real, 07/12/2026):** nas duas perguntas a IA chamou o servidor `faculdade` (`Called faculdade`), sem acesso ao banco por outro caminho.

```text
❯ Quais cursos existem na faculdade?

  Called faculdade

A faculdade tem 5 cursos. Busquei a lista pelo servidor MCP faculdade:

│ ID │ Curso                               │ Descrição                                        │ Carga horária │
│ 1  │ Análise e Desenvolvimento de Sistemas │ Desenvolvimento de software do back ao front.  │ 2000 h        │
│ 2  │ Ciência da Computação               │ Fundamentos de computação, algoritmos e teoria.  │ 3200 h        │
│ 5  │ Ciência de Dados                    │ Estatística, Big Data e aprendizado de máquina.  │ 2400 h        │
│ 3  │ Engenharia de Software              │ Processos, qualidade e arquitetura de software.  │ 3600 h        │
│ 4  │ Sistemas de Informação              │ Tecnologia aplicada aos negócios.                │ 3000 h        │

A resposta veio com cache: MISS, ou seja, os dados saíram do banco e não do Redis.
Se você chamar de novo em seguida, deve aparecer HIT.

❯ Procure usuários com o nome "elisa"

  Called faculdade

A busca por "elisa" encontrou 1 pessoa:

│ ID │ Nome           │ E-mail              │ Score │
│ 1  │ Eloísa Brandão │ teste@faculdade.com │ 3.46  │

A busca encontrou "Eloísa" mesmo com o texto "elisa", sem acento e com uma letra trocada.
Isso mostra que a busca aproximada do Elasticsearch está funcionando.
```

A primeira pergunta usou o `listar_cursos`, que também devolve o status do cache do Redis. A segunda usou o `buscar_usuarios`, que vai ao Elasticsearch com `fuzziness: AUTO` e `asciifolding`.

## Observabilidade (Prometheus e Grafana)

O `nodeweb` usa o `prom-client` (`utils/metrics.js`). O `MetricsMiddleware` é o primeiro do router e mede toda requisição por `method`, `route` (o padrão do Express, como `/courses/:id`) e `status`. Assim, os 401 e os 404 também entram na conta.

| Métrica | Onde é contada |
| --- | --- |
| `http_requests_total{method,route,status}` e `http_request_duration_seconds` | `MetricsMiddleware` |
| `cache_hits_total{cache}` e `cache_misses_total{cache}` | `CacheService.remember` (cache-aside do Redis) |
| `jobs_dispatched_total{job_name,queue}` | `createJob().dispatch`: o `SyncElasticJob` sai do `nodeweb`, o `SaveMessageJob` sai do `nodewebsocket` |

O label do Job se chama `job_name` porque `job` já é um label do próprio Prometheus.

**O `/metrics` fica fechado ao navegador.** O `MetricsController` responde em `GET /metrics` no `nodeweb`, e o `nodewebsocket` também expõe o seu `/metrics`. Pelo navegador, `http://localhost:8080/api/metrics` dá 404 no Nginx. O `prometheus-container` busca as métricas a cada 5 s (`docker/prometheus/prometheus.yml`) pela `data-network`. Ele não tem `ports:`, e o Nginx nem resolve o nome `prometheus_host`.

**O Grafana é provisionado a partir de arquivos.** O datasource fica em `docker/grafana/provisioning/datasources`. O painel "Faculdade · API, cache e jobs" fica em `docker/grafana/dashboards/faculdade.json` e já abre como tela inicial. Ele mostra:
- requisições por segundo (total e por rota)
- taxa de erro 4xx + 5xx (percentual e por rota)
- cache hit rate (geral e por namespace)
- jobs despachados por Job
- latência p95 por rota

O Prometheus e o Grafana guardam os dados nos volumes `prometheus-volume` e `grafana-volume`.

![Painel do Grafana com tráfego](docs/img/grafana-dashboard.png)

No print, os erros vêm de chamadas feitas de propósito para testar o painel: `GET /me` sem cookie (401) e `GET /courses/999` (404). Os Jobs são `SyncElasticJob` despachados por edições do perfil (`PUT /me`).

Para gerar tráfego e ver o painel se mexer, rode algumas vezes as chamadas `curl` da seção API. Para ver um MISS, edite o perfil, o que invalida o cache de `users`.

## Logs dos workers

Um container por fila, cada um com o seu `command:`:

```sh
docker compose logs -f nodeworkersyncelastic-container nodeworkersavemessage-container
```

```text
nodeworkersyncelastic-container-1  | Worker ouvindo a fila "sync-elastic" com os Jobs: SyncElasticJob
nodeworkersyncelastic-container-1  | [sync-elastic] SyncElasticJob OK em 116ms {"payload":{"userId":1},"result":{"action":"index","result":"updated"}}
nodeworkersavemessage-container-1  | Worker ouvindo a fila "save-message" com os Jobs: SaveMessageJob
nodeworkersavemessage-container-1  | [save-message] SaveMessageJob OK em 8ms {"payload":{"course_id":2,"user_id":2,"content":"Oi, Eloísa! Aqui é a Ana...","created_at":"2026-12-07T20:08:07.857Z"},"result":{"id":3,"course_id":2}}
```

Se um Job falha, o worker tenta de novo até 3 vezes, esperando 3 s, depois 6 s. Depois disso, descarta a mensagem com um log de erro.

## Cache Redis (cache-aside)

`GET /users` e `GET /courses` passam pelo `CacheService` (`app/Services/CacheService.js`):

1. A chave é montada pelos parâmetros da página: `users:page=1:limit=10`, `courses:page=2:limit=5`.
2. Se a chave existe, a resposta vem do Redis com `X-Cache: HIT`.
3. Se não existe, a resposta vem do Postgres, é gravada no Redis com TTL de `CACHE_TTL_SECONDS` (60 s no `.env.example`) e sai com `X-Cache: MISS`.
4. Toda escrita invalida o namespace, ou seja, apaga as páginas guardadas com `SCAN` e `DEL`:
   - `users`: cadastro (`POST /users`), `PUT /me`, `DELETE /me` e o envio de foto (a lista mostra se o usuário tem foto).
   - `courses`: `POST`, `PUT` e `DELETE /courses`.

O Redis só entra na `data-network` e não tem `ports:`. Também não tem volume: é cache, e se refaz sozinho. Se ele cair, a API continua respondendo pelo Postgres (sempre `MISS`), com um aviso no log do `nodeweb`. As telas V2 e V6 mostram o selo HIT ou MISS da última resposta.

Para conferir:

```sh
curl -s -b cookie.txt -D - -o /dev/null "http://localhost:8080/api/users?page=1&limit=5" | grep -i x-cache   # MISS
curl -s -b cookie.txt -D - -o /dev/null "http://localhost:8080/api/users?page=1&limit=5" | grep -i x-cache   # HIT
docker compose exec redis-container redis-cli --scan                      # users:page=1:limit=5
docker compose exec redis-container redis-cli TTL "users:page=1:limit=5"   # segundos restantes
```

## Desenvolvimento (HMR)

Este modo é separado do build e fica num container próprio, que só sobe quando o profile `dev` é ligado:

```sh
docker compose --profile dev up -d nodevitehmr-container
```

A tela abre em http://localhost:5173/login.html e recarrega a cada alteração em `resources/`. O Vite repassa o `/api` ao `nodeweb` e o `/socket.io` ao `nodewebsocket`, pela `edge-network`. Essa porta só é publicada nesse modo, e só para desenvolvimento.

## Diagramas

- Modelo de dados: [docs/modelo.md](docs/modelo.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)

## O que não ficou pronto

Nada do briefing ficou de fora. Tudo foi testado do zero numa pasta limpa, seguindo este README.
