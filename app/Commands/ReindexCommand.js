import { createCommand } from '../../utils/command.js'
import UserIndexService from '../Services/UserIndexService.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'
import sequelize from '../../database/connections/sequelize.js'
import rabbit from '../../database/connections/rabbit.js'

/**
 * Lê os usuários do Postgres e despacha UM SyncElasticJob por registro.
 * O Command não escreve no índice: quem indexa é o worker da fila sync-elastic.
 */
export default createCommand({
    name: 'reindex',
    description: 'Despacha um SyncElasticJob por usuário (o worker sync-elastic reconstrói o índice)',
    handle: async () => {
        const ids = await UserIndexService.listAllIds()

        await Promise.all(ids.map((userId) => SyncElasticJob.dispatch({ userId })))

        console.log(`${ids.length} SyncElasticJob despachados na fila ${SyncElasticJob.queue}.`)

        await rabbit.close()
        await sequelize.close()
    }
})
