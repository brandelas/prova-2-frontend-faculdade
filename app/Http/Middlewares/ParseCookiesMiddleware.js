const safeDecode = (value) => {
    try {
        return decodeURIComponent(value)
    } catch {
        return value
    }
}

/**
 * Lê o cabeçalho Cookie ("a=1; auth_token=xyz") e monta request.cookies = { a: '1', auth_token: 'xyz' }.
 */
export const parseCookieHeader = (header) => Object.fromEntries(
    String(header ?? '')
        .split(';')
        .map((pair) => pair.trim())
        .filter((pair) => pair.includes('='))
        .map((pair) => {
            const separator = pair.indexOf('=')
            return [pair.slice(0, separator).trim(), safeDecode(pair.slice(separator + 1).trim())]
        })
)

export default function ParseCookiesMiddleware(request, response, next) {
    request.cookies = parseCookieHeader(request.headers.cookie)
    return next()
}
