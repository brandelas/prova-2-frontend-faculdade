import fs from 'node:fs/promises'
import path from 'node:path'
import UserModel from '../Models/UserModel.js'
import { HttpError } from '../../utils/httpError.js'
import CacheService, { CACHE_NAMESPACES } from './CacheService.js'

/** Pasta das fotos: no compose é o volume nomeado storage-volume. */
export const PICTURES_PATH = path.resolve(import.meta.dirname, '..', '..', 'storage', 'users')

export const ALLOWED_EXTENSIONS = Object.freeze(['jpg', 'jpeg', 'png', 'gif', 'webp'])

const MIME_BY_EXTENSION = Object.freeze({
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp'
})

export const extensionOf = (fileName) => path.extname(String(fileName ?? '')).slice(1).toLowerCase()
export const isAllowedImage = (fileName) => ALLOWED_EXTENSIONS.includes(extensionOf(fileName))

/** Nome do arquivo no disco: nunca o nome enviado pelo cliente. */
export const pictureFileName = (userId, originalName) => `user-${userId}-${Date.now()}.${extensionOf(originalName)}`

/** Apaga um arquivo de foto (ignora se não existe). */
async function deleteFile(fileName) {
    if (!fileName) {
        return
    }

    await fs.rm(path.join(PICTURES_PATH, path.basename(fileName)), { force: true })
}

/** Grava o nome do novo arquivo no usuário e apaga a foto anterior. */
async function replace(userId, fileName) {
    const user = await UserModel.findByPk(userId)

    if (!user) {
        await deleteFile(fileName)
        throw new HttpError(404, 'Usuário não encontrado')
    }

    const previous = user.picture
    await user.update({ picture: fileName })
    await deleteFile(previous)
    // O diretório (GET /users) mostra o campo picture: a foto nova invalida as páginas guardadas
    await CacheService.forget(CACHE_NAMESPACES.users)

    return user.toJSON()
}

/** Caminho e tipo da foto de um usuário, para o Controller devolver o arquivo. */
async function locate(userId) {
    const user = await UserModel.findByPk(userId)

    if (!user?.picture) {
        throw new HttpError(404, 'Usuário sem foto')
    }

    const filePath = path.join(PICTURES_PATH, path.basename(user.picture))
    const isOnDisk = await fs.access(filePath).then(() => true).catch(() => false)

    if (!isOnDisk) {
        throw new HttpError(404, 'Arquivo da foto não encontrado')
    }

    return { filePath, contentType: MIME_BY_EXTENSION[extensionOf(user.picture)] ?? 'application/octet-stream' }
}

export default { deleteFile, replace, locate }
