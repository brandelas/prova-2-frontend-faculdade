/** Nome do cookie em que o servidor grava o JWT (path=/, SameSite=Strict). */
export const AUTH_COOKIE = 'auth_token'

export const isAuthCookiePresent = (): boolean =>
    document.cookie.split(';').some((pair) => pair.trim().startsWith(`${AUTH_COOKIE}=`))

/** Logout e todo 401: apaga o cookie com max-age=0. É o ÚNICO lugar do token no navegador. */
export const clearAuthCookie = (): void => {
    document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0; SameSite=Strict`
}
