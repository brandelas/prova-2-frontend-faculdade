import { connect as amqpConnect } from 'amqplib'
import { setTimeout as wait } from 'node:timers/promises'

const MAX_ATTEMPTS = 15
const RETRY_DELAY_MS = 2000

const url = () => {
    const user = encodeURIComponent(process.env.RABBITMQ_USER ?? 'guest')
    const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD ?? 'guest')
    return `amqp://${user}:${password}@${process.env.RABBITMQ_HOST ?? 'rabbitmq_host'}:${process.env.RABBITMQ_PORT ?? 5672}`
}

/** Conexão e canal únicos por processo (guardados num objeto: só const). */
const state = { connection: null, channel: null, connecting: null }

async function connectWithRetry(attempt = 1) {
    try {
        return await amqpConnect(url())
    } catch (error) {
        if (attempt >= MAX_ATTEMPTS) {
            throw error
        }

        console.warn(`RabbitMQ indisponível (tentativa ${attempt}/${MAX_ATTEMPTS}); nova tentativa em ${RETRY_DELAY_MS / 1000}s`)
        await wait(RETRY_DELAY_MS)
        return connectWithRetry(attempt + 1)
    }
}

async function openChannel() {
    const connection = await connectWithRetry()
    // Canal com confirmação: o broker avisa quando recebeu cada mensagem (nenhum Job se perde no close)
    const channel = await connection.createConfirmChannel()

    connection.on('close', () => {
        state.connection = null
        state.channel = null
    })

    state.connection = connection
    state.channel = channel
    return channel
}

/** Canal pronto para uso (abre na primeira chamada; chamadas simultâneas esperam a mesma abertura). */
async function getChannel() {
    if (state.channel) {
        return state.channel
    }

    state.connecting = state.connecting ?? openChannel().finally(() => { state.connecting = null })
    return state.connecting
}

const toBuffer = (message) => Buffer.from(JSON.stringify(message))

/**
 * Fila durável de Jobs: publica uma mensagem persistente e só resolve quando o RabbitMQ confirma
 * que recebeu. Sem isso, um Command que fecha a conexão logo depois de despachar perde a última mensagem.
 */
async function publish(queue, message) {
    const channel = await getChannel()
    await channel.assertQueue(queue, { durable: true })

    return new Promise((resolve, reject) => {
        channel.sendToQueue(queue, toBuffer(message), { persistent: true, contentType: 'application/json' }, (error) => {
            if (error) {
                reject(error)
                return
            }

            resolve(true)
        })
    })
}

/** Consome a fila de Jobs, uma mensagem por vez (prefetch 1); onMessage decide ack/nack. */
async function consume(queue, onMessage) {
    const channel = await getChannel()
    await channel.assertQueue(queue, { durable: true })
    await channel.prefetch(1)

    return channel.consume(queue, (message) => {
        if (!message) {
            return
        }

        onMessage(message, channel)
    }, { noAck: false })
}

/** Exchange fanout (chat): publica para TODAS as filas ligadas a ele. */
async function notify(exchange, event, payload) {
    const channel = await getChannel()
    await channel.assertExchange(exchange, 'fanout', { durable: false })
    return channel.publish(exchange, '', toBuffer({ event, payload }))
}

/** Fila DINÂMICA (nome vazio, exclusiva deste processo) ligada ao exchange: cada servidor websocket tem a sua. */
async function subscribe(exchange, onNotification) {
    const channel = await getChannel()
    await channel.assertExchange(exchange, 'fanout', { durable: false })
    const { queue } = await channel.assertQueue('', { exclusive: true, autoDelete: true })
    await channel.bindQueue(queue, exchange, '')

    await channel.consume(queue, (message) => {
        if (!message) {
            return
        }

        const { event, payload } = JSON.parse(message.content.toString())
        onNotification(event, payload)
    }, { noAck: true })

    return queue
}

const CLOSE_TIMEOUT_MS = 3000

/** Fecha a conexão (que fecha os canais). Com teto de tempo: um Command nunca fica preso esperando o broker. */
async function close() {
    const connection = state.connection
    state.channel = null
    state.connection = null

    if (!connection) {
        return
    }

    await Promise.race([
        connection.close().catch(() => undefined),
        wait(CLOSE_TIMEOUT_MS)
    ])
}

export default { getChannel, publish, consume, notify, subscribe, close }
