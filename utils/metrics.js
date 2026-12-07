import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client'

/**
 * Métricas no formato que o Prometheus lê (GET /metrics). Um registro por processo:
 * o nodeweb e o nodewebsocket expõem o deles; quem busca (pull) e guarda é o Prometheus, quem desenha é o Grafana.
 */
export const register = new Registry()

// Métricas do próprio processo Node: memória, CPU, event loop
collectDefaultMetrics({ register })

/** Cada requisição HTTP, por método, rota (o padrão, ex.: /courses/:id) e status. Base do req/s e da taxa de erro. */
export const httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Requisições HTTP atendidas, por método, rota e status',
    labelNames: ['method', 'route', 'status'],
    registers: [register]
})

/** Duração das requisições (o Grafana tira o p95 dos buckets). */
export const httpRequestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [register]
})

/** Cache-aside do Redis: leitura achou a chave (HIT)... */
export const cacheHitsTotal = new Counter({
    name: 'cache_hits_total',
    help: 'Leituras do cache Redis que acharam a chave (X-Cache: HIT), por namespace',
    labelNames: ['cache'],
    registers: [register]
})

/** ... ou não achou e foi ao Postgres (MISS). */
export const cacheMissesTotal = new Counter({
    name: 'cache_misses_total',
    help: 'Leituras do cache Redis que não acharam a chave e foram ao Postgres (X-Cache: MISS), por namespace',
    labelNames: ['cache'],
    registers: [register]
})

/** Jobs publicados nas filas do RabbitMQ, por Job e fila. */
export const jobsDispatchedTotal = new Counter({
    name: 'jobs_dispatched_total',
    help: 'Jobs despachados para as filas do RabbitMQ, por Job (job_name, porque "job" é o label do próprio Prometheus) e fila',
    labelNames: ['job_name', 'queue'],
    registers: [register]
})

/** Texto do /metrics e o Content-Type que o Prometheus espera. */
export async function renderMetrics() {
    return { contentType: register.contentType, body: await register.metrics() }
}
