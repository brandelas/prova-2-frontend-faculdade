import jwt from 'jsonwebtoken'

/**
 * Valida o JWT do cookie auth_token. Usado pelo AuthMiddleware (HTTP) e, na etapa do chat,
 * pelo handshake do websocket: a mesma regra nos dois lugares.
 * Devolve { userId } ou { error } com a mensagem do motivo (ausente, expirado, inválido).
 */
function verify(token) {
    if (!token) {
        return { error: 'Token ausente' }
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET)
        const userId = Number(payload?.sub)

        if (!Number.isInteger(userId) || userId <= 0) {
            return { error: 'Token inválido' }
        }

        return { userId }
    } catch (error) {
        const isExpired = error?.name === 'TokenExpiredError'
        return { error: isExpired ? 'Token expirado' : 'Token inválido' }
    }
}

export default { verify }
