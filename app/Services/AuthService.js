import jwt from 'jsonwebtoken'
import UserService from './UserService.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, isFilledText } from '../../utils/validation.js'

export const AUTH_COOKIE = 'auth_token'

/** Validade do JWT em segundos: o cookie usa o MESMO valor no max-age. */
export const tokenLifetimeSeconds = () => Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 86400)

/** Login: confere a senha com bcrypt e devolve um JWT assinado com expiração. */
async function login({ email, password }) {
    assertValid([
        [!isFilledText(email), 'email é obrigatório'],
        [!isFilledText(password), 'password é obrigatório']
    ])

    const user = await UserService.verifyCredentials({ email, password })

    if (!user) {
        throw new HttpError(401, 'E-mail ou senha inválidos')
    }

    const expiresIn = tokenLifetimeSeconds()
    const token = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { expiresIn })

    return { token, expiresIn, user }
}

export default { login }
