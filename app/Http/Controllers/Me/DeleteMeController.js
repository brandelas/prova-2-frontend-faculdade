import UserService from '../../../Services/UserService.js'
import SyncElasticJob from '../../../Jobs/SyncElasticJob.js'
import { createController } from '../../../../utils/controller.js'
import { dispatchSafely } from '../../../../utils/job.js'

/** DELETE /me: exclui a própria conta; o worker tira o documento do índice. */
export default createController(async function DeleteMeController(request, response) {
    await UserService.remove(request.userId)
    await dispatchSafely(SyncElasticJob, { userId: request.userId })

    return response.status(204).end()
})
