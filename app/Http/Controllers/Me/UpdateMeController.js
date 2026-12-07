import UserService from '../../../Services/UserService.js'
import SyncElasticJob from '../../../Jobs/SyncElasticJob.js'
import { createController } from '../../../../utils/controller.js'
import { dispatchSafely } from '../../../../utils/job.js'

/** PUT /me: edita o próprio perfil (no lugar de PUT /users/:id) e despacha a reindexação. */
export default createController(async function UpdateMeController(request, response) {
    const { name, email, password } = request.body ?? {}
    const user = await UserService.update(request.userId, { name, email, password })

    await dispatchSafely(SyncElasticJob, { userId: user.id })

    return response.json(user)
})
