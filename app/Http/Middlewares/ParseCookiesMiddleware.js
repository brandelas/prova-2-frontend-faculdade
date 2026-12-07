import { parseCookieHeader } from '../../../utils/cookies.js'

/** Monta request.cookies a partir do cabeçalho Cookie (o AuthMiddleware lê o auth_token daqui). */
export default function ParseCookiesMiddleware(request, response, next) {
    request.cookies = parseCookieHeader(request.headers.cookie)
    return next()
}
