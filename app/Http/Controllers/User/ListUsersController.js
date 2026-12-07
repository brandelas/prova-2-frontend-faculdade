import UserService from '../../../Services/UserService.js'
import { createController } from '../../../../utils/controller.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /users?page=&limit= : diretório paginado e sem senha. O header X-Cache diz se veio do Redis (HIT) ou do Postgres (MISS). */
export default createController(async function ListUsersController(request, response) {
    const { value, status } = await UserService.list(parsePagination(request.query))
    return response.set('X-Cache', status).json(value)
})
