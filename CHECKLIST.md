# Checklist da Prova 2 (contra o briefing)

Legenda: `[x]` feito e validado · `[ ]` pendente. Atualizado ao fim de cada etapa.

## Entrega (zera se falhar)

- [x] Repositório NOVO, vazio, PÚBLICO (não é fork): https://github.com/brandelas/prova-2-frontend-faculdade (conferido na API do GitHub: public, fork false)
- [x] `.env`, `node_modules` e `public/` fora do git (só `.env.example`)
- [x] README no template do professor, testado numa pasta limpa (etapa 12: cópia só com os arquivos do git, `cp .env.example .env`, `up -d --build`, migrate, seed e reindex, login, cache, busca, chat, MCP, Prometheus e Grafana conferidos; depois `down -v` e `up` de novo recriando o site)
- [ ] Fork do repo do professor só para o PR, branch `2325096-prova-2`
- [ ] Diretório `2325096-prova-2/entrega.md` no formato do template (Repositório / Integrante 1 / Nome / RA)
- [ ] PR com o título `PROVA-2 · 2325096 · Eloísa Brandão`, aberto até 15/12/2026 23:59:59.999
- [ ] Último commit até 15/12/2026 23:59:59.999
- [ ] Presença e assinatura em 14/12/2026

## 1 · Docker Compose, volume de estáticos, `.env` e entrega (1,0)

- [x] `docker compose up -d --build` sobe tudo, sem passo escondido (etapa 12, na pasta limpa: 12 containers no ar e o compilador sai com 0; Commands no formato do template `docker compose run --rm nodecommand-container node _command.js migrate`)
- [x] `public-volume` escrito pelo `nodevitecompiler-container` e montado `:ro` no Nginx (etapa 4)
- [x] Build todo no Docker (`down -v` e depois `up` recria o site, testado; `public/` não existe no host) (etapa 4)
- [x] Volumes nomeados: Postgres, Elasticsearch, RabbitMQ, Prometheus, Grafana (etapa 10)
- [x] Segredos só no `.env` (`.env` no .gitignore, `.env.example` sem segredo real)
- [x] README e diagramas coerentes com o compose (etapa 11: os 15 containers, as redes, as portas e os volumes do diagrama conferidos contra o `docker compose config`)

## 2 · Redes: fronteira e dados (1,0)

- [x] `edge-network` e `data-network` conforme a tabela 7.1 (etapa 11; o `nodemcp` virou ponte na etapa 10)
- [x] Postgres, RabbitMQ, Elasticsearch e Redis só na data-network e sem `ports:` (o RabbitMQ publica só o painel 15672) (etapa 7: Redis recusado do host e do Nginx, alcançado pelo nodeweb)
- [x] 4 testes no README: `network inspect`, `nc` do host (recusa), `nc` do Nginx (falha), `nc` do nodeweb (conecta) (etapa 11, saídas reais)

## 3 · Unidades de execução e entrypoints (1,5)

- [x] `_web.js` ✔, `_command.js` ✔, `_worker.js --queue=x` ✔ (etapa 6), `_websocket.js` ✔ (etapa 8), `_mcp.js` ✔ (etapa 9)
- [x] Fábricas (`createEvent`, `createJob`, `createCommand`, `createTool`) validando as entradas (etapa 2, testadas)
- [x] Loaders varrem as pastas, unidade nova = arquivo novo (`loadCommands`, `loadJobs`, `loadEvents`, `loadTools`)
- [x] Commands `migrate`, `seed` (usuário `teste@faculdade.com` / `123456`, senha em bcrypt) e `reindex` (etapa 6)
- [x] Nome por papel (`XxxController`, `XxxEvent`, `XxxJob`, `XxxCommand`, `XxxTool`) (conferido na etapa 11)
- [x] Regra de negócio em `app/Services`, unidades finas (etapa 12: nenhum Controller, Event, Job ou Tool importa Model ou conexão; o maior tem 28 linhas; os Commands só fecham as conexões no fim)
- [x] Um `command:` por container (conferido no `docker compose config` na etapa 11)

## 4 · Websocket, Events, Worker e Jobs (1,5)

- [x] `chat:join` (confere N×N pelo Service), `chat:message`, `chat:typing` em `app/Events/Chat/` (etapa 8: não matriculado recusado, mensagem vazia recusada, "digitando" testado)
- [x] JWT do cookie no handshake (`io.use`), `socket.data.userId` (etapa 8: sem cookie e com token inválido dão 401 no handshake)
- [x] Exchange fanout e fila dinâmica por servidor websocket (etapa 8: testado com 2 servidores, `--scale nodewebsocket-container=2`)
- [x] `SaveMessageJob` (fila `save-message`, container `nodeworkersavemessage-container`) ✔ (etapa 8) e `SyncElasticJob` (fila `sync-elastic`, container `nodeworkersyncelastic-container`) ✔ (etapa 6), um container cada
- [x] Logs dos workers no README (etapa 8)
- [x] Quem está online na sala (etapa 12: `ChatPresenceService` no Redis, evento `chat:presence`; testado com várias abas, troca de sala e desconexão)
- [x] Nenhum Job se perde no despacho (etapa 12: canal com confirmação do RabbitMQ; antes o `reindex` perdia o último Job ao fechar a conexão, agora 12 de 12 indexados)

## 5 · Elasticsearch e Redis (1,0)

- [x] Índice `users` (só `name`, `email`, `created_at`), sincronizado só pelo `SyncElasticJob` no worker; cadastro, edição e exclusão despacham o Job (etapa 6, testado)
- [x] `GET /search/users?q=` com `multi_match`, `fuzziness: AUTO` e `asciifolding`, em formato paginado (etapa 6)
- [x] Command `reindex` despachando um Job por registro (etapa 6)
- [x] Cache-aside com TTL em `users` e `courses`, invalidação nas escritas, header `X-Cache` (etapa 7: HIT/MISS, TTL, invalidação em cadastro, `/me`, foto e cursos, e Redis fora do ar testados)

## 6 · Servidor MCP (0,5)

- [x] `_mcp.js` e `nodemcp` com porta publicada (etapa 9: `nodemcp-container`, http://localhost:3003/mcp, e também stdio)
- [x] 3 Tools em `snake_case`, com `.describe()` e description dizendo quando usar e quando não usar (`buscar_usuarios`, `listar_cursos`, `ultimas_mensagens_da_sala`)
- [x] Prova no README: `tools/list`, `tools/call` (etapa 9) e pergunta à IA (Claude Code ligado em http://localhost:3003/mcp: `listar_cursos` e `buscar_usuarios` chamados, conversa colada na seção "Servidor MCP")

## 7 · Observabilidade (0,5)

- [x] `prom-client`, middleware com method, route e status (`MetricsMiddleware`, `http_requests_total`) (etapa 10)
- [x] Métricas `cache_hits_total`, `cache_misses_total`, `jobs_dispatched_total` (etapa 10: os dois Jobs aparecem no Prometheus)
- [x] `/metrics` fechado ao navegador, Prometheus fazendo scrape pela data-network (etapa 10: `/api/metrics` = 404, alvos nodeweb e nodewebsocket `up`, Prometheus sem `ports:`)
- [x] Dashboard do Grafana provisionado: req/s por rota, 4xx e 5xx, cache hit rate (etapa 10, com print no README)

## 8 · API, modelo, cookie e API Contextual (1,0)

- [x] 3 entidades ou mais, com Model, migration e CRUD: User (`POST /users`, `GET /users`, `/me` GET/PUT/DELETE), Address (`/me/addresses`), Course (`/courses`) (etapa 3)
- [x] N×N com pivô (`UserCourseModel`) e endpoints `POST /me/courses` e `DELETE /me/courses/:id` (etapa 3)
- [x] 1×N com FK (`addresses.user_id`) (etapa 3)
- [x] `POST /users` público com bcrypt, `POST /login` com `bcrypt.compare` (etapa 1)
- [x] Upload multipart validado (jpg, jpeg, png, gif, webp) em `POST /me/picture` e `GET /me/picture` devolvendo a imagem (etapa 3)
- [x] Paginação com `page`, `limit`, `total`, `next`, `data` em `/users` e `/courses` (etapa 3)
- [x] Cookie `auth_token` (`path=/`, `SameSite=Strict`, `max-age` igual ao do JWT) (etapa 1)
- [x] `AuthMiddleware` único (token ausente, inválido e expirado, sempre 401) (etapa 3)
- [x] Rotas `/me` com id só do token, nenhuma resposta com `password` (etapa 3)

## 9 · Tipagem e generics (1,0)

- [x] `strict: true`, `tsc --noEmit` limpo, sem `any` (o build do Docker roda `tsc --noEmit` antes do `vite build`) (etapa 4)
- [x] Um tipo por entidade em `resources/js/types/` (User, Address, Course, Message), tipos derivados com `Omit`, `Pick`, `Partial` (etapa 4)
- [x] Funções de API tipadas, `Paginated<T>`, `useAxios<T>` e generics próprios: `useForm<TValues>`, `createCrudApi<T, TCreate, TUpdate>`, `fetchPage<T>`, `Table<T>`, `RowActions<T>` (etapas 4 e 5)
- [x] `ClientToServerEvents` e `ServerToClientEvents` (`types/socket.ts`), `Ack<T>`, `ChatMessage = Omit<Message, 'id'> & { key }` e `emitWithAck<E>` genérico (etapa 8)

## 10 · Views React e fontes ECMAScript (1,0)

- [x] V1 login e cadastro (testada no navegador: validação, erro 401, cadastro, login com cookie) (etapa 4)
- [x] V2 lista paginada (selo HIT/MISS do Redis, testado no navegador na etapa 7) · V3 perfil · V4 upload com preview · V5 endereços · V6 CRUD de cursos · V7 matrícula N×N (etapa 5, testadas no navegador)
- [x] V8 busca com debounce de 300 ms (`useDebounce<T>`; 13 teclas = 1 requisição, testado) (etapa 6)
- [x] V9 chat (etapa 8: conversa ao vivo entre o navegador e outra usuária, histórico, "digitando", troca de sala)
- [x] 3 estados (loading, erro, sucesso) em toda tela, 401 volta ao login (testado), Header com botão de sair (etapa 5)
- [x] ESM, sem `else`, sem `let` e sem `var`, sem `require`, booleanos `isXxx` (etapa 12: varredura limpa; `isNextAvailable`, `isQueryFilled`, `isChanged`, `isSendEnabled`, `isAuthCookiePresent`) · Vite com `root: 'resources'`, um HTML por view, HMR em container separado (profile `dev`)

## Documentação

- [x] `docs/modelo.md` (erDiagram com 1×N, pivô N×N e campo de imagem)
- [x] `docs/arquitetura.md` (entrypoints, redes, portas, fluxo do chat), batendo com o compose (etapa 11)
