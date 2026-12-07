import { createContext, useContext } from 'react'
import type { User } from '../types/User'

export interface CurrentUserValue {
    user: User
    reloadUser: () => void
}

export const CurrentUserContext = createContext<CurrentUserValue | null>(null)

/** Usuário logado (vem do GET /me feito pelo ProtectedLayout). */
export function useCurrentUser(): CurrentUserValue {
    const value = useContext(CurrentUserContext)

    if (!value) {
        throw new Error('useCurrentUser precisa estar dentro do ProtectedLayout')
    }

    return value
}
