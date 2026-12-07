/**
 * Erro de regra de negócio com o status HTTP que ele representa.
 * Os Services lançam; o Controller só traduz para a resposta (handleError).
 */
export class HttpError extends Error {
    constructor(status, message, details = undefined) {
        super(message)
        this.status = status
        this.details = details
    }
}

export const isHttpError = (error) => error instanceof HttpError

/** Resposta padrão de erro dos Controllers: HttpError vira o status dele, o resto vira 500. */
export function handleError(response, error) {
    if (isHttpError(error)) {
        return response.status(error.status).json({ error: error.message, details: error.details })
    }

    console.error(error)
    return response.status(500).json({ error: 'Erro interno do servidor' })
}
