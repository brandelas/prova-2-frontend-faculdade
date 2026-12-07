import AuthService, { AUTH_COOKIE } from '../../../Services/AuthService.js'
import { createController } from '../../../../utils/controller.js'

/**
 * POST /login (público): confere a senha (bcrypt.compare) e grava o JWT no cookie auth_token
 * (path=/, SameSite=Strict, max-age igual à validade do JWT). O token não vai no corpo.
 */
export default createController(async function LoginController(request, response) {
    const { email, password } = request.body ?? {}
    const { token, expiresIn, user } = await AuthService.login({ email, password })

    response.cookie(AUTH_COOKIE, token, { path: '/', sameSite: 'strict', maxAge: expiresIn * 1000 })

    return response.json({ user, expiresIn })
})
