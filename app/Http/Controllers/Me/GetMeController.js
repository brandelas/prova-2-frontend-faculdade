import UserService from '../../../Services/UserService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /me: o próprio perfil. O id vem SÓ do token (request.userId). */
export default createController(async function GetMeController(request, response) {
    return response.json(await UserService.findById(request.userId))
})
