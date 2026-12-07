import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { getMe } from '../api/meApi'
import { LOGIN_PAGE } from '../api/_clientApi'
import { useAxios } from '../hooks/useAxios'
import { CurrentUserContext } from '../hooks/useCurrentUser'
import { isAuthCookiePresent } from '../utils/authCookie'
import { Alert } from './Alert'
import { Header } from './Header'
import { Loading } from './Loading'

interface ProtectedLayoutProps {
    children: ReactNode
}

/**
 * Sem token, sem tela: sem o cookie vai direto ao login; com cookie, confere no GET /me
 * (token inválido ou expirado → 401 → o cliente Axios apaga o cookie e volta ao login).
 */
export function ProtectedLayout({ children }: ProtectedLayoutProps) {
    const isLoggedIn = isAuthCookiePresent()
    const { data: user, error, isLoading, reload } = useAxios((signal) => getMe(signal), [])

    useEffect(() => {
        if (!isLoggedIn) {
            window.location.assign(LOGIN_PAGE)
        }
    }, [isLoggedIn])

    // Só a PRIMEIRA carga troca a tela pelo "carregando": um reloadUser() depois não desmonta a view
    if (!isLoggedIn || (isLoading && !user)) {
        return <main className="app-main"><Loading label="Verificando sua sessão..." /></main>
    }

    if (!user) {
        return <main className="app-main"><Alert kind="error" message={error ?? 'Não foi possível carregar sua sessão'} /></main>
    }

    return (
        <CurrentUserContext.Provider value={{ user, reloadUser: reload }}>
            <Header />
            <main className="app-main">{children}</main>
        </CurrentUserContext.Provider>
    )
}
