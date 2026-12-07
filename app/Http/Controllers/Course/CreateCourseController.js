import CourseService from '../../../Services/CourseService.js'
import { createController } from '../../../../utils/controller.js'

/** POST /courses */
export default createController(async function CreateCourseController(request, response) {
    return response.status(201).json(await CourseService.create(request.body))
})
