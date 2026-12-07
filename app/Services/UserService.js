import bcrypt from 'bcrypt'
import { Op } from 'sequelize'
import UserModel from '../Models/UserModel.js'
import PictureService from './PictureService.js'
import CacheService, { CACHE_NAMESPACES, cacheKey } from './CacheService.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, isFilledText, isValidEmail } from '../../utils/validation.js'
import { toPaginated } from '../../utils/pagination.js'

const BCRYPT_ROUNDS = 10
const MIN_PASSWORD_LENGTH = 6

const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase()
const isWeakPassword = (password) => !isFilledText(password) || password.length < MIN_PASSWORD_LENGTH
const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS)

async function assertEmailIsFree(email, exceptUserId = 0) {
    const existing = await UserModel.findOne({ where: { email, id: { [Op.ne]: exceptUserId } } })

    if (existing) {
        throw new HttpError(409, 'Este e-mail já está cadastrado')
    }
}

async function findModel(id) {
    const user = await UserModel.findByPk(id)

    if (!user) {
        throw new HttpError(404, 'Usuário não encontrado')
    }

    return user
}

/** Cadastro público: valida, grava a senha com hash bcrypt e devolve o usuário SEM senha. */
async function create({ name, email, password }) {
    assertValid([
        [!isFilledText(name), 'name é obrigatório'],
        [!isValidEmail(email), 'email inválido'],
        [isWeakPassword(password), `password precisa de ao menos ${MIN_PASSWORD_LENGTH} caracteres`]
    ])

    const normalizedEmail = normalizeEmail(email)
    await assertEmailIsFree(normalizedEmail)

    const user = await UserModel.create({ name: name.trim(), email: normalizedEmail, password: await hashPassword(password) })
    await CacheService.forget(CACHE_NAMESPACES.users)

    return user.toJSON()
}

/** Confere e-mail e senha com bcrypt.compare. Devolve o usuário (sem senha) ou null. */
async function verifyCredentials({ email, password }) {
    const user = await UserModel.scope('withPassword').findOne({ where: { email: normalizeEmail(email) } })

    if (!user) {
        return null
    }

    const isPasswordValid = await bcrypt.compare(String(password ?? ''), user.password)

    if (!isPasswordValid) {
        return null
    }

    return user.toJSON()
}

async function findById(id) {
    const user = await findModel(id)
    return user.toJSON()
}

/** O usuário do token ainda existe? (conta excluída com token ainda válido = não autenticado) */
async function exists(id) {
    return (await UserModel.count({ where: { id } })) > 0
}

/** Edição do PRÓPRIO perfil (PUT /me): só os campos enviados mudam; senha nova passa pelo bcrypt. */
async function update(id, { name, email, password }) {
    const isNameSent = name !== undefined
    const isEmailSent = email !== undefined
    const isPasswordSent = password !== undefined && password !== ''

    assertValid([
        [isNameSent && !isFilledText(name), 'name não pode ficar vazio'],
        [isEmailSent && !isValidEmail(email), 'email inválido'],
        [isPasswordSent && isWeakPassword(password), `password precisa de ao menos ${MIN_PASSWORD_LENGTH} caracteres`]
    ])

    const user = await findModel(id)
    const normalizedEmail = normalizeEmail(email)

    if (isEmailSent) {
        await assertEmailIsFree(normalizedEmail, id)
    }

    const changes = {
        ...(isNameSent ? { name: name.trim() } : {}),
        ...(isEmailSent ? { email: normalizedEmail } : {}),
        ...(isPasswordSent ? { password: await hashPassword(password) } : {})
    }

    await user.update(changes)
    await CacheService.forget(CACHE_NAMESPACES.users)
    return findById(id)
}

/** Exclui a PRÓPRIA conta (DELETE /me), com a foto do disco. */
async function remove(id) {
    const user = await findModel(id)
    await PictureService.deleteFile(user.picture)
    await user.destroy()
    await CacheService.forget(CACHE_NAMESPACES.users)
}

async function loadPage(pagination) {
    const { limit, offset } = pagination
    const { count, rows } = await UserModel.findAndCountAll({ order: [['name', 'ASC'], ['id', 'ASC']], limit, offset })

    return toPaginated(pagination, count, rows.map((user) => user.toJSON()))
}

/**
 * Diretório de usuários (GET /users), paginado, sem senha, com cache-aside no Redis.
 * Devolve { value, status }: status (HIT ou MISS) vira o header X-Cache.
 */
async function list(pagination) {
    const { page, limit } = pagination
    return CacheService.remember(cacheKey(CACHE_NAMESPACES.users, { page, limit }), () => loadPage(pagination))
}

export default { create, verifyCredentials, findById, exists, update, remove, list }
