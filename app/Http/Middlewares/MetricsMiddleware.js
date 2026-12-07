import { httpRequestDuration, httpRequestsTotal } from '../../../utils/metrics.js'

/** Sem rota casada (ex.: 401 do AuthMiddleware): usa o caminho com os números trocados por :id, para não explodir os labels. */
const routeLabel = (request, status) => {
    if (request.route) {
        return `${request.baseUrl}${request.route.path}`
    }

    if (status === 404) {
        return 'rota_inexistente'
    }

    return request.path.replace(/\/\d+(?=\/|$)/g, '/:id')
}

/**
 * Mede TODA requisição: method, route e status, quando a resposta termina.
 * Fica antes de tudo no router, para contar também os 401 e os 404.
 */
export default function MetricsMiddleware(request, response, next) {
    const stopTimer = httpRequestDuration.startTimer()

    response.on('finish', () => {
        const labels = { method: request.method, route: routeLabel(request, response.statusCode), status: String(response.statusCode) }

        httpRequestsTotal.inc(labels)
        stopTimer(labels)
    })

    return next()
}
