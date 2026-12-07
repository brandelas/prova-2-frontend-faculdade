import CourseModel from '../Models/CourseModel.js'
import UserCourseModel from '../Models/UserCourseModel.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, toId } from '../../utils/validation.js'

/**
 * Matrícula: a relação N×N usuário ↔ curso (pivô user_courses).
 * O usuário vem SEMPRE do token. isEnrolled é a regra que o chat:join usa para liberar a sala.
 */

async function listCourses(userId) {
    const enrollments = await UserCourseModel.findAll({ where: { user_id: userId }, attributes: ['course_id'] })
    const courseIds = enrollments.map(({ course_id }) => course_id)

    return CourseModel.findAll({ where: { id: courseIds }, order: [['name', 'ASC']] })
}

/** Associa os cursos do array (os que já estavam ficam como estão). Devolve a lista atualizada. */
async function attach(userId, courseIds) {
    const isValidList = Array.isArray(courseIds) && courseIds.length > 0
    const ids = isValidList ? [...new Set(courseIds.map(Number))] : []

    assertValid([
        [!isValidList, 'courseIds precisa ser uma lista com ao menos um id'],
        [ids.some((id) => !Number.isInteger(id) || id <= 0), 'courseIds só aceita ids inteiros positivos']
    ])

    const found = await CourseModel.count({ where: { id: ids } })

    if (found !== ids.length) {
        throw new HttpError(404, 'Um ou mais cursos não existem')
    }

    await UserCourseModel.bulkCreate(
        ids.map((course_id) => ({ user_id: userId, course_id })),
        { ignoreDuplicates: true }
    )

    return listCourses(userId)
}

/** Desassocia um curso. */
async function detach(userId, courseId) {
    const removed = await UserCourseModel.destroy({ where: { user_id: userId, course_id: toId(courseId, 'Curso não encontrado') } })

    if (removed === 0) {
        throw new HttpError(404, 'Você não está matriculado neste curso')
    }

    return listCourses(userId)
}

async function isEnrolled(userId, courseId) {
    const id = Number(courseId)

    if (!Number.isInteger(id) || id <= 0) {
        return false
    }

    const enrollment = await UserCourseModel.findOne({ where: { user_id: userId, course_id: id } })
    return Boolean(enrollment)
}

export default { listCourses, attach, detach, isEnrolled }
