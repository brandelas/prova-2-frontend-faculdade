import { setTimeout as wait } from 'node:timers/promises'
import redis from '../../database/connections/redis.js'
import { cacheHitsTotal, cacheMissesTotal } from '../../utils/metrics.js'

/**
 * Cache-aside no Redis:
 *  - leitura: procura a chave; achou = HIT; não achou = MISS, busca no Postgres e grava com TTL.
 *  - escrita: o Service que altera os dados apaga as chaves do namespace (invalidação).
 * O Redis é só atalho: se ele cair, tudo segue funcionando pelo Postgres (sempre MISS).
 */
export const CACHE_HIT = 'HIT'
export const CACHE_MISS = 'MISS'

/** Namespaces (prefixo das chaves): users:page=1:limit=10, courses:page=2:limit=5 ... */
export const CACHE_NAMESPACES = Object.freeze({ users: 'users', courses: 'courses' })

const toPositiveInt = (value, fallback) => {
    const number = Number.parseInt(String(value ?? ''), 10)
    return Number.isInteger(number) && number > 0 ? number : fallback
}

export const CACHE_TTL_SECONDS = toPositiveInt(process.env.CACHE_TTL_SECONDS, 60)

/** O Redis nunca pode deixar a API lenta: cada operação tem um teto curto. */
const REDIS_TIMEOUT_MS = 500

const withTimeout = (promise) => Promise.race([
    promise,
    wait(REDIS_TIMEOUT_MS).then(() => { throw new Error('Redis não respondeu a tempo') })
])

const warn = (action, error) => console.warn(`Cache ${action} ignorado: ${error.message}`)

/** Namespace da chave (users:page=1:limit=10 → users): é o label das métricas de cache. */
const namespaceOf = (key) => key.split(':')[0]

/** Chave estável a partir dos parâmetros da listagem. */
export const cacheKey = (namespace, params) =>
    [namespace, ...Object.entries(params).map(([name, value]) => `${name}=${value}`)].join(':')

async function read(key) {
    try {
        const client = await withTimeout(redis.getClient())
        const cached = await withTimeout(client.get(key))
        return cached === null ? null : JSON.parse(cached)
    } catch (error) {
        warn('de leitura', error)
        return null
    }
}

async function write(key, value) {
    try {
        const client = await withTimeout(redis.getClient())
        await withTimeout(client.setEx(key, CACHE_TTL_SECONDS, JSON.stringify(value)))
    } catch (error) {
        warn('de escrita', error)
    }
}

/** SCAN (não bloqueia o Redis, ao contrário do KEYS) até o cursor voltar a "0". */
async function scanKeys(client, pattern, cursor = '0', found = []) {
    const { cursor: nextCursor, keys } = await withTimeout(client.scan(cursor, { MATCH: pattern, COUNT: 100 }))
    const allKeys = [...found, ...keys]

    return String(nextCursor) === '0' ? allKeys : scanKeys(client, pattern, String(nextCursor), allKeys)
}

/**
 * Cache-aside: devolve { value, status }. status vira o header X-Cache (HIT ou MISS).
 * loader só roda no MISS.
 */
async function remember(key, loader) {
    const cached = await read(key)

    if (cached !== null) {
        cacheHitsTotal.inc({ cache: namespaceOf(key) })
        return { value: cached, status: CACHE_HIT }
    }

    cacheMissesTotal.inc({ cache: namespaceOf(key) })
    const value = await loader()
    await write(key, value)

    return { value, status: CACHE_MISS }
}

/** Invalidação: apaga todas as páginas guardadas de um namespace. Devolve quantas chaves saíram. */
async function forget(namespace) {
    try {
        const client = await withTimeout(redis.getClient())
        const keys = await scanKeys(client, `${namespace}:*`)

        if (keys.length > 0) {
            await withTimeout(client.del(keys))
        }

        return keys.length
    } catch (error) {
        warn('de invalidação', error)
        return 0
    }
}

export default { remember, forget }
