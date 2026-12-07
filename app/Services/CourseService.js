import CourseModel from '../Models/CourseModel.js'
import CacheService, { CACHE_NAMESPACES, cacheKey } from './CacheService.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, isFilledText, toId } from '../../utils/validation.js'
import { toPaginated } from '../../utils/pagination.js'

const isPositiveInt = (value) => Number.isInteger(Number(value)) && Number(value) > 0

function validate(data, isPartial) {
    const isNameMissing = !isPartial && data.name === undefined
    const isWorkloadMissing = !isPartial && data.workload_hours === undefined

    assertValid([
        [isNameMissing || (data.name !== undefined && !isFilledText(data.name)), 'name é obrigatório'],
        [isWorkloadMissing || (data.workload_hours !== undefined && !isPositiveInt(data.workload_hours)), 'workload_hours precisa ser um inteiro maior que zero'],
        [data.description !== undefined && data.description !== null && typeof data.description !== 'string', 'description precisa ser texto']
    ])
}

const pickFields = ({ name, description, workload_hours }) => ({
    ...(name !== undefined ? { name: name.trim() } : {}),
    ...(description !== undefined ? { description: description?.trim() || null } : {}),
    ...(workload_hours !== undefined ? { workload_hours: Number(workload_hours) } : {})
})

async function findModel(id) {
    const course = await CourseModel.findByPk(toId(id, 'Curso não encontrado'))

    if (!course) {
        throw new HttpError(404, 'Curso não encontrado')
    }

    return course
}

async function loadPage(pagination) {
    const { limit, offset } = pagination
    const { count, rows } = await CourseModel.findAndCountAll({ order: [['name', 'ASC'], ['id', 'ASC']], limit, offset })

    return toPaginated(pagination, count, rows.map((course) => course.toJSON()))
}

/** GET /courses paginado, com cache-aside no Redis. Devolve { value, status } (status = header X-Cache). */
async function list(pagination) {
    const { page, limit } = pagination
    return CacheService.remember(cacheKey(CACHE_NAMESPACES.courses, { page, limit }), () => loadPage(pagination))
}

/** Toda escrita em cursos apaga as páginas guardadas no cache. */
const forgetList = () => CacheService.forget(CACHE_NAMESPACES.courses)

async function findById(id) {
    return findModel(id)
}

async function create(data) {
    validate(data ?? {}, false)
    const course = await CourseModel.create(pickFields(data))
    await forgetList()
    return course
}

async function update(id, data) {
    validate(data ?? {}, true)
    const course = await findModel(id)
    await course.update(pickFields(data))
    await forgetList()
    return course
}

async function remove(id) {
    const course = await findModel(id)
    await course.destroy()
    await forgetList()
}

export default { list, findById, create, update, remove }
