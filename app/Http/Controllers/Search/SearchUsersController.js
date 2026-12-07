import UserIndexService from '../../../Services/UserIndexService.js'
import { createController } from '../../../../utils/controller.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /search/users?q=&page=&limit= : busca no Elasticsearch (fuzziness), formato paginado. */
export default createController(async function SearchUsersController(request, response) {
    return response.json(await UserIndexService.search(request.query.q, parsePagination(request.query)))
})
