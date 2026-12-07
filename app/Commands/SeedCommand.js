import { createCommand } from '../../utils/command.js'
import SeedService, { TEST_USER } from '../Services/SeedService.js'
import sequelize from '../../database/connections/sequelize.js'
import redis from '../../database/connections/redis.js'

export default createCommand({
    name: 'seed',
    description: 'Popula usuários, endereços, cursos e matrículas (N×N), com um usuário de login conhecido',
    handle: async () => {
        const result = await SeedService.seed()
        await sequelize.close()
        await redis.close()

        if (result.isSkipped) {
            console.log(`Seed já aplicado (${TEST_USER.email} existe). Nada a fazer.`)
            return
        }

        const { users, courses, addresses, enrollments } = result
        console.log(`Seed concluído: ${users} usuários, ${courses} cursos, ${addresses} endereços, ${enrollments} matrículas.`)
        console.log(`Login de teste: ${TEST_USER.email} / ${TEST_USER.password}`)
    }
})
