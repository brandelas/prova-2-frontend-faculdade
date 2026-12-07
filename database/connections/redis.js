import { createClient } from 'redis'
import { setTimeout as wait } from 'node:timers/promises'

const url = () => `redis://${process.env.REDIS_HOST ?? 'redis_host'}:${process.env.REDIS_PORT ?? 6379}`

/** Cliente único por processo (guardado num objeto: só const). Conecta na primeira vez que alguém usa o cache. */
const state = { client: null, connecting: null, isDown: false }

function buildClient() {
    const client = createClient({
        url: url(),
        // Sem fila offline: com o Redis fora, o comando falha na hora e a API segue pelo Postgres
        disableOfflineQueue: true,
        socket: {
            connectTimeout: 2000,
            reconnectStrategy: (retries) => Math.min(retries * 200, 2000)
        }
    })

    // Um aviso por queda (e um por volta), sem repetir o erro a cada nova tentativa
    client.on('error', (error) => {
        if (!state.isDown) {
            console.warn(`Redis indisponível: ${error.message}. As listagens seguem sem cache.`)
        }

        state.isDown = true
    })

    client.on('ready', () => {
        if (state.isDown) {
            console.log('Redis de volta: cache reativado.')
        }

        state.isDown = false
    })

    return client
}

/** Cliente pronto para uso. Reconectando: falha na hora (quem chama trata como "sem cache"). */
async function getClient() {
    if (!state.client) {
        state.client = buildClient()
    }

    if (state.client.isReady) {
        return state.client
    }

    if (state.client.isOpen) {
        throw new Error('Redis reconectando')
    }

    state.connecting = state.connecting ?? state.client.connect().finally(() => { state.connecting = null })
    await state.connecting
    return state.client
}

/** O Redis nunca pode deixar a API ou o chat lentos: cada operação tem um teto curto. */
const OPERATION_TIMEOUT_MS = 500

function withTimeout(promise) {
    return Promise.race([
        promise,
        wait(OPERATION_TIMEOUT_MS).then(() => { throw new Error('Redis não respondeu a tempo') })
    ])
}

const CLOSE_TIMEOUT_MS = 3000

/** Fecha o cliente (Commands chamam no fim para o processo terminar). Com teto de tempo, como o RabbitMQ. */
async function close() {
    const client = state.client
    state.client = null

    if (!client?.isOpen) {
        return
    }

    if (!client.isReady) {
        client.destroy()
        return
    }

    await Promise.race([
        client.close().catch(() => undefined),
        wait(CLOSE_TIMEOUT_MS)
    ])
}

export default { getClient, withTimeout, close }
