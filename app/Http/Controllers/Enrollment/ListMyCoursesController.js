import EnrollmentService from '../../../Services/EnrollmentService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /me/courses: cursos em que o usuário do token está matriculado (N×N). */
export default createController(async function ListMyCoursesController(request, response) {
    return response.json(await EnrollmentService.listCourses(request.userId))
})
