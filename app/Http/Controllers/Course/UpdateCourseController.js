import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'

/** PUT /courses/:id */
export default createController(async function UpdateCourseController(request, response) {
    return response.json(await CourseService.update(request.params.id, request.body))
})
