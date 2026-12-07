import UserService from '../../../Services/UserService.js'
import { createController } from '../../../../utils/controller.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /users?page=&limit= : diretório de usuários, paginado e sem senha. */
export default createController(async function ListUsersController(request, response) {
    return response.json(await UserService.list(parsePagination(request.query)))
})
