import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /courses/:id */
export default createController(async function GetCourseController(request, response) {
    return response.json(await CourseService.findById(request.params.id))
})
