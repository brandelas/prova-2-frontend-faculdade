import { createJob } from '../../utils/job.js'
import UserIndexService from '../Services/UserIndexService.js'

/**
 * Fila sync-elastic. Payload: { userId }. O Job lê o estado ATUAL do usuário no Postgres
 * e espelha no índice: existe → indexa; não existe mais → remove. Serve para criar, editar e excluir.
 * É o ÚNICO lugar que escreve no Elasticsearch.
 */
export default createJob({
    name: 'SyncElasticJob',
    queue: 'sync-elastic',
    handle: ({ userId }) => UserIndexService.sync(userId)
})
