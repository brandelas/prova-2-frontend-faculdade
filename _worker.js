import path from 'node:path'
import { parseArgs } from 'node:util'
import { setTimeout as wait } from 'node:timers/promises'
import bootstrap from './bootstrap.js'
import rabbit from './database/connections/rabbit.js'
import loadJobs from './utils/loadJobs.js'

/**
 * Entrypoint do worker: node _worker.js --queue=<fila>
 * Consome UMA fila e roda os Jobs dela (o loader varre app/Jobs). Um container por fila.
 */
bootstrap()

const { values } = parseArgs({ options: { queue: { type: 'string' } } })
const queue = values.queue

if (!queue) {
    console.error('Uso: node _worker.js --queue=<fila>')
    process.exit(1)
}

const jobs = await loadJobs(path.join(import.meta.dirname, 'app', 'Jobs'), queue)
const MAX_ATTEMPTS = 3
const RETRY_DELAY_MS = 3000

if (Object.keys(jobs).length === 0) {
    console.error(`Nenhum Job registrado para a fila "${queue}".`)
    process.exit(1)
}

/** Recebe uma mensagem, roda o Job e confirma. Falhou: espera e tenta de novo até MAX_ATTEMPTS, depois descarta com log. */
async function handleMessage(message, channel) {
    const { job: name, payload, attempt = 1 } = JSON.parse(message.content.toString())
    const job = jobs[name]
    const startedAt = Date.now()

    if (!job) {
        console.error(`[${queue}] Job desconhecido: ${name}. Mensagem descartada.`)
        channel.ack(message)
        return
    }

    try {
        const result = await job.handle(payload)
        console.log(`[${queue}] ${name} OK em ${Date.now() - startedAt}ms`, JSON.stringify({ payload, result }))
    } catch (error) {
        console.error(`[${queue}] ${name} falhou (tentativa ${attempt}/${MAX_ATTEMPTS}):`, error.message)

        if (attempt < MAX_ATTEMPTS) {
            await wait(RETRY_DELAY_MS * attempt)
            await rabbit.publish(queue, { job: name, payload, attempt: attempt + 1 })
        }
    } finally {
        channel.ack(message)
    }
}

await rabbit.consume(queue, handleMessage)

console.log(`Worker ouvindo a fila "${queue}" com os Jobs: ${Object.keys(jobs).join(', ')}`)
