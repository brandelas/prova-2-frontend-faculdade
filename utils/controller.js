import { handleError } from './httpError.js'

/**
 * Envolve um Controller (função nomeada XxxController) com o try/catch padrão:
 * HttpError vira o status dele, o resto vira 500. O Controller fica só com validar → Service → responder.
 */
export function createController(handler) {
    if (typeof handler !== 'function' || !handler.name.endsWith('Controller')) {
        throw new Error('createController precisa de uma função nomeada XxxController.')
    }

    const wrapped = async (request, response, next) => {
        try {
            return await handler(request, response, next)
        } catch (error) {
            return handleError(response, error)
        }
    }

    Object.defineProperty(wrapped, 'name', { value: handler.name })
    return wrapped
}
