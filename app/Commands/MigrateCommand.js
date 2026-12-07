import { createCommand } from '../../utils/command.js'
import MigrationService from '../Services/MigrationService.js'
import sequelize from '../../database/connections/sequelize.js'

export default createCommand({
    name: 'migrate',
    description: 'Cria as tabelas pendentes (users, addresses, courses, user_courses, messages)',
    handle: async () => {
        const executed = await MigrationService.migrate()

        executed.forEach((file) => console.log(`Executada: ${file}`))
        console.log(executed.length ? 'Migrations finalizadas.' : 'Nenhuma migration pendente.')

        await sequelize.close()
    }
})
