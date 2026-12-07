import rabbit from '../database/connections/rabbit.js'
import { jobsDispatchedTotal } from './metrics.js'

/**
 * Fábrica de Job (unidade do entrypoint _worker.js).
 * name: o nome que viaja na mensagem da fila. queue: a fila em que o Job é despachado e consumido.
 * handle(payload): faz o trabalho chamando um Service. O Job só enxerga o payload.
 * dispatch(payload): publica { job, payload } na fila; quem executa é o worker daquela fila.
 */
export function createJob({ name, queue, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Job precisa receber um name válido.')
    }

    if (!queue || typeof queue !== 'string') {
        throw new Error(`Job ${name} precisa receber a queue em que roda.`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Job ${name} precisa receber um handle(payload) válido.`)
    }

    const dispatch = async (payload = {}) => {
        await rabbit.publish(queue, { job: name, payload, dispatchedAt: new Date().toISOString() })
        jobsDispatchedTotal.inc({ job_name: name, queue })
    }

    return Object.freeze({ name, queue, handle, dispatch })
}

/**
 * Despacho que não derruba a resposta HTTP: a escrita no Postgres já aconteceu;
 * se a fila estiver fora, registra no log (o Command reindex corrige depois).
 */
export async function dispatchSafely(job, payload) {
    try {
        await job.dispatch(payload)
        return true
    } catch (error) {
        console.error(`Falha ao despachar ${job.name} na fila ${job.queue}:`, error.message)
        return false
    }
}
