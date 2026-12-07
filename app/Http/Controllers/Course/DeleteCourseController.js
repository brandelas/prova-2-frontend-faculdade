import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'

/** DELETE /courses/:id */
export default createController(async function DeleteCourseController(request, response) {
    await CourseService.remove(request.params.id)
    return response.status(204).end()
})
