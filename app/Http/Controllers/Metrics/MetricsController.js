import { createController } from '../../../../utils/controller.js'
import { renderMetrics } from '../../../../utils/metrics.js'

/**
 * GET /metrics: só para o Prometheus, que chega pela data-network.
 * Pelo navegador não existe: o Nginx responde 404 em /api/metrics.
 */
export default createController(async function MetricsController(request, response) {
    const { contentType, body } = await renderMetrics()
    return response.set('Content-Type', contentType).send(body)
})
