import TokenService from '../../Services/TokenService.js'
import UserService from '../../Services/UserService.js'
import { AUTH_COOKIE } from '../../Services/AuthService.js'

/**
 * O ÚNICO middleware de autenticação. Protege tudo, exceto POST /login e POST /users.
 * Lê o JWT só do cookie auth_token, distingue ausente, inválido e expirado (sempre 401)
 * e coloca o id do token em request.userId: é a única fonte do "quem sou eu" da API.
 * Token válido de uma conta que já foi excluída também é 401.
 */
export default async function AuthMiddleware(request, response, next) {
    const { userId, error } = TokenService.verify(request.cookies?.[AUTH_COOKIE])

    if (error) {
        return response.status(401).json({ error })
    }

    try {
        const isExistingUser = await UserService.exists(userId)

        if (!isExistingUser) {
            return response.status(401).json({ error: 'Usuário do token não existe mais' })
        }
    } catch (lookupError) {
        return next(lookupError)
    }

    request.userId = userId
    return next()
}
