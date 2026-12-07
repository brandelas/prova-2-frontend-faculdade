import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /courses?page=&limit= (paginado). O header X-Cache diz se veio do Redis (HIT) ou do Postgres (MISS). */
export default createController(async function ListCoursesController(request, response) {
    const { value, status } = await CourseService.list(parsePagination(request.query))
    return response.set('X-Cache', status).json(value)
})
