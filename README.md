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
docker compose run --rm nodecommand-container migrate
docker compose run --rm nodecommand-container seed
docker compose run --rm nodecommand-container reindex
```

O `docker compose up -d --build` também compila o frontend: o `nodevitecompiler-container` roda `tsc --noEmit` e `vite build`, grava o resultado no volume `public-volume` e termina. O Nginx só sobe depois que esse build termina com sucesso.

Variáveis do `.env` que **precisam ser preenchidas**: nenhuma. O `.env.example` já funciona como está. Para expor a máquina, troque as senhas e o `JWT_SECRET`.

## Endereços

| O que | URL |
| --- | --- |
| Aplicação (Nginx) | http://localhost:8080 |
| Painel do RabbitMQ | http://localhost:15672 (usuário e senha: `RABBITMQ_USER` / `RABBITMQ_PASSWORD` do `.env`) |

## Usuário de teste

E-mail: `teste@faculdade.com` · Senha: `123456` (criado pelo `seed`, com a senha em bcrypt)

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

A tela abre em http://localhost:5173/login.html e recarrega a cada alteração em `resources/`. O Vite repassa o `/api` ao `nodeweb` pela `edge-network`. Essa porta só é publicada nesse modo, e só para desenvolvimento.

## Diagramas

- Modelo de dados: [docs/modelo.md](docs/modelo.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)

## O que não ficou pronto

Em andamento (o projeto está sendo construído por etapas): websocket e chat (V9), servidor MCP, Prometheus e Grafana, provas de rede e diagrama de arquitetura.
