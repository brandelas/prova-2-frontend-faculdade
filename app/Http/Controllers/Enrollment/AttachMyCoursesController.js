import EnrollmentService from '../../../Services/EnrollmentService.js'
import { createController } from '../../../../utils/controller.js'

/** POST /me/courses { courseIds: [1, 2] }: associa (matricula) o usuário do token. */
export default createController(async function AttachMyCoursesController(request, response) {
    const { courseIds } = request.body ?? {}
    return response.status(201).json(await EnrollmentService.attach(request.userId, courseIds))
})
