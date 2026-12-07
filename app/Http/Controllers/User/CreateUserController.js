import UserService from '../../../Services/UserService.js'
import SyncElasticJob from '../../../Jobs/SyncElasticJob.js'
import { createController } from '../../../../utils/controller.js'
import { dispatchSafely } from '../../../../utils/job.js'

/**
 * POST /users (público): cadastro com senha em bcrypt. A resposta nunca traz a senha.
 * Responde na hora e só DESPACHA o SyncElasticJob: quem indexa é o worker.
 */
export default createController(async function CreateUserController(request, response) {
    const { name, email, password } = request.body ?? {}
    const user = await UserService.create({ name, email, password })

    await dispatchSafely(SyncElasticJob, { userId: user.id })

    return response.status(201).json(user)
})
