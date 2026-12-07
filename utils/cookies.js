const safeDecode = (value) => {
    try {
        return decodeURIComponent(value)
    } catch {
        return value
    }
}

/**
 * Lê o cabeçalho Cookie ("a=1; auth_token=xyz") e devolve { a: '1', auth_token: 'xyz' }.
 * Usado pelo ParseCookiesMiddleware (HTTP) e pelo handshake do websocket (io.use).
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
