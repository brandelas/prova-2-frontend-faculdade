import redis from '../../database/connections/redis.js'

/**
 * Quem está online em cada sala do chat, guardado no Redis (compartilhado entre TODOS os servidores websocket).
 *   chat:online:<courseId>        hash userId → quantas conexões (abas) a pessoa tem na sala
 *   chat:online:<courseId>:names  hash userId → nome
 * É estado efêmero de conexão (como o "digitando"): nada vai para o Postgres.
 */
const EXPIRE_SECONDS = 24 * 60 * 60

const countsKey = (courseId) => `chat:online:${courseId}`
const namesKey = (courseId) => `chat:online:${courseId}:names`

const { withTimeout } = redis

const warn = (action, error) => console.warn(`Presença (${action}) ignorada: ${error.message}`)

/** Mais uma conexão desta pessoa na sala. */
async function join(courseId, user) {
    try {
        const client = await withTimeout(redis.getClient())
        await withTimeout(client.multi()
            .hIncrBy(countsKey(courseId), String(user.id), 1)
            .hSet(namesKey(courseId), String(user.id), user.name)
            .expire(countsKey(courseId), EXPIRE_SECONDS)
            .expire(namesKey(courseId), EXPIRE_SECONDS)
            .exec())
    } catch (error) {
        warn('entrada', error)
    }
}

/** Uma conexão a menos; na última, a pessoa sai da lista. */
async function leave(courseId, userId) {
    try {
        const client = await withTimeout(redis.getClient())
        const remaining = await withTimeout(client.hIncrBy(countsKey(courseId), String(userId), -1))

        if (remaining > 0) {
            return
        }

        await withTimeout(client.multi()
            .hDel(countsKey(courseId), String(userId))
            .hDel(namesKey(courseId), String(userId))
            .exec())
    } catch (error) {
        warn('saída', error)
    }
}

/** Lista de quem está online na sala, em ordem alfabética. Sem Redis: lista vazia (o chat segue funcionando). */
async function list(courseId) {
    try {
        const client = await withTimeout(redis.getClient())
        const [counts, names] = await withTimeout(Promise.all([client.hGetAll(countsKey(courseId)), client.hGetAll(namesKey(courseId))]))

        return Object.entries(counts)
            .filter(([, count]) => Number(count) > 0)
            .map(([id]) => ({ id: Number(id), name: names[id] ?? `Usuário ${id}` }))
            .sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'))
    } catch (error) {
        warn('lista', error)
        return []
    }
}

export default { join, leave, list }
