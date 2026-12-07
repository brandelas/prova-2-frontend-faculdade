# Modelo de dados

Domínio: **Faculdade**. Cada usuário tem endereços, se matricula em cursos e conversa no chat de cada curso em que está matriculado.

| Entidade | Tabela | Papel na prova |
| --- | --- | --- |
| `User` | `users` | entidade 1 (login, cadastro, perfil `/me`). Campo de imagem: `picture` |
| `Address` | `addresses` | entidade 2, **1×N** com `User` (`addresses.user_id`), CRUD em `/me/addresses` |
| `Course` | `courses` | entidade 3, CRUD em `/courses`, é a **sala do chat** |
| `UserCourse` | `user_courses` | **pivô N×N** `User ↔ Course` (matrícula), em `/me/courses` |
| `Message` | `messages` | mensagens do chat, gravadas só pelo `SaveMessageJob` |

```mermaid
erDiagram
    users ||--o{ addresses : "1×N (user_id)"
    users ||--o{ user_courses : "matricula"
    courses ||--o{ user_courses : "recebe"
    courses ||--o{ messages : "sala do chat"
    users ||--o{ messages : "autor"

    users {
        int id PK
        string name
        string email UK
        string password "hash bcrypt, nunca sai na resposta"
        string picture "nullable, nome do arquivo da foto (imagem)"
        timestamp created_at
        timestamp updated_at
    }

    addresses {
        int id PK
        int user_id FK "dono, vem do token"
        string street
        string number
        string city
        string state
        string zip_code
        timestamp created_at
        timestamp updated_at
    }

    courses {
        int id PK
        string name
        string description "nullable"
        int workload_hours
        timestamp created_at
        timestamp updated_at
    }

    user_courses {
        int user_id PK,FK
        int course_id PK,FK
        timestamp created_at
    }

    messages {
        int id PK
        int course_id FK
        int user_id FK
        string content
        timestamp created_at
    }
```

## Relações

- **1×N:** `users` → `addresses` por `addresses.user_id` (`ON DELETE CASCADE`).
- **N×N:** `users` ↔ `courses` pela tabela pivô `user_courses` (chave primária composta `user_id` + `course_id`). Associar: `POST /me/courses` com `{ "courseIds": [1, 2] }`. Desassociar: `DELETE /me/courses/:id`.
- **Imagem:** `users.picture` guarda só o nome do arquivo. O arquivo fica no volume `storage-volume`. Envio: `POST /me/picture`. Leitura: `GET /me/picture`.
- **Chat:** a sala é um `Course`. Só entra no `chat:join` quem tem linha em `user_courses` para aquele curso.

## Elasticsearch

Índice `users`, com o `id` do Postgres como id do documento e os campos `name` e `email`. A senha e a foto nunca entram no índice.
