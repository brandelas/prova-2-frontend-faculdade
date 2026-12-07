import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /courses?page=&limit= (paginado) */
export default createController(async function ListCoursesController(request, response) {
    return response.json(await CourseService.list(parsePagination(request.query)))
})
