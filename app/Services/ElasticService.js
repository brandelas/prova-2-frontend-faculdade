import elastic from '../../database/connections/elastic.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Cópia dos usuários no Elasticsearch, índice "users". O Postgres é a fonte da verdade.
 * Escrita (index/delete): SÓ pelo SyncElasticJob, no worker da fila sync-elastic.
 * Leitura (search): pelo Controller /search/users e pela Tool do MCP.
 */
export const USERS_INDEX = 'users'

/** Só o que a busca precisa. Senha, foto e qualquer campo sensível NUNCA entram no índice. */
const toDocument = ({ name, email, created_at }) => ({ name, email, created_at })

/** "folded": minúsculas e SEM acento (asciifolding), para "eloisa" achar "Eloísa" e "elisa" ficar a 1 letra. */
const MAPPING = {
    settings: {
        analysis: {
            analyzer: {
                folded: { type: 'custom', tokenizer: 'standard', filter: ['lowercase', 'asciifolding'] },
                folded_email: { type: 'custom', tokenizer: 'letter', filter: ['lowercase', 'asciifolding'] }
            }
        }
    },
    mappings: {
        properties: {
            name: { type: 'text', analyzer: 'folded', fields: { keyword: { type: 'keyword' } } },
            email: { type: 'text', analyzer: 'folded_email', fields: { keyword: { type: 'keyword' } } },
            created_at: { type: 'date' }
        }
    }
}

const isStatus = (...statuses) => ({ validateStatus: (status) => statuses.includes(status) })

/** Cria o índice com o mapeamento, se ainda não existe. */
async function ensureIndex() {
    const { status } = await elastic.head(`/${USERS_INDEX}`, isStatus(200, 404))

    if (status === 200) {
        return false
    }

    await elastic.put(`/${USERS_INDEX}`, MAPPING, isStatus(200, 400))
    return true
}

/** Cria ou substitui o documento do usuário (id do Postgres = id do documento). */
async function indexUser(user) {
    await ensureIndex()
    const { data } = await elastic.put(`/${USERS_INDEX}/_doc/${user.id}?refresh=true`, toDocument(user))
    return data.result
}

/** Remove o documento; 404 não é erro (o objetivo é ele não existir). */
async function deleteUser(id) {
    const { data } = await elastic.delete(`/${USERS_INDEX}/_doc/${id}?refresh=true`, isStatus(200, 404))
    return data.result ?? 'not_found'
}

/**
 * Busca tolerante a erro de digitação: multi_match nos campos de texto com fuzziness AUTO.
 * Devolve o formato paginado da API (page, limit, total, next, data).
 */
async function searchUsers(text, pagination) {
    const { page, limit, offset } = pagination
    const { status, data } = await elastic.post(`/${USERS_INDEX}/_search`, {
        from: offset,
        size: limit,
        track_total_hits: true,
        query: {
            multi_match: {
                query: text,
                fields: ['name^2', 'email'],
                fuzziness: 'AUTO',
                operator: 'and'
            }
        }
    }, isStatus(200, 404))

    if (status === 404) {
        return toPaginated(pagination, 0, [])
    }

    const results = data.hits.hits.map(({ _id, _score, _source }) => ({ id: Number(_id), name: _source.name, email: _source.email, score: _score }))
    return toPaginated({ page, limit }, data.hits.total.value, results)
}

export default { ensureIndex, indexUser, deleteUser, searchUsers }
