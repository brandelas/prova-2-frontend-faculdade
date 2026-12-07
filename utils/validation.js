import { HttpError } from './httpError.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isFilledText = (value) => typeof value === 'string' && value.trim().length > 0
export const isValidEmail = (value) => isFilledText(value) && EMAIL_PATTERN.test(value.trim())

/** Converte o :id da URL em inteiro positivo; id inválido responde 404 (o recurso não existe). */
export function toId(value, notFoundMessage = 'Registro não encontrado') {
    const id = Number(value)

    if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(404, notFoundMessage)
    }

    return id
}

/**
 * Recebe uma lista de [condição de erro, mensagem] e lança 422 com todas as mensagens
 * cujas condições forem verdadeiras. Sem erro, não faz nada.
 */
export function assertValid(rules) {
    const errors = rules.filter(([isInvalid]) => isInvalid).map(([, message]) => message)

    if (errors.length > 0) {
        throw new HttpError(422, 'Dados inválidos', errors)
    }
}
