import UserModel from '../Models/UserModel.js'
import ElasticService from './ElasticService.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, isFilledText } from '../../utils/validation.js'

/**
 * Ponte entre o Postgres (fonte da verdade) e o índice "users".
 * sync roda dentro do worker; search é usado pelo Controller e pela Tool; ids pelo Command reindex.
 */

/** Espelha um usuário no índice conforme o estado atual no Postgres. */
async function sync(userId) {
    const id = Number(userId)

    if (!Number.isInteger(id) || id <= 0) {
        throw new Error(`userId inválido: ${userId}`)
    }

    const user = await UserModel.findByPk(id)

    if (!user) {
        return { action: 'delete', result: await ElasticService.deleteUser(id) }
    }

    return { action: 'index', result: await ElasticService.indexUser(user.toJSON()) }
}

/** Busca no índice (texto obrigatório). */
async function search(text, pagination) {
    const query = String(text ?? '').trim()

    assertValid([[!isFilledText(query), 'Informe o termo de busca em ?q=']])

    try {
        return await ElasticService.searchUsers(query, pagination)
    } catch (error) {
        console.error('Erro na busca do Elasticsearch:', error.message)
        throw new HttpError(503, 'Busca indisponível no momento')
    }
}

/** Todos os ids de usuários, em ordem: o reindex despacha um Job por id. */
async function listAllIds() {
    const users = await UserModel.findAll({ attributes: ['id'], order: [['id', 'ASC']] })
    return users.map(({ id }) => id)
}

export default { sync, search, listAllIds }
