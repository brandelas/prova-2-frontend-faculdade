import EnrollmentService from '../../../Services/EnrollmentService.js'
import { createController } from '../../../../utils/controller.js'

/** DELETE /me/courses/:id : desassocia (cancela a matrícula). */
export default createController(async function DetachMyCourseController(request, response) {
    return response.json(await EnrollmentService.detach(request.userId, request.params.id))
})
