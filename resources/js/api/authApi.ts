import clientApi from './_clientApi'
import type { LoginCredentials, LoginResponse, User, UserCreate } from '../types/User'

/** POST /login: o servidor grava o JWT no cookie auth_token (Set-Cookie). */
export async function login({ email, password }: LoginCredentials): Promise<LoginResponse> {
    const body = new URLSearchParams({ email, password })
    const { data } = await clientApi.post<LoginResponse>('/login', body)
    return data
}

/** POST /users: cadastro público. */
export async function register(user: UserCreate): Promise<User> {
    const { data } = await clientApi.post<User>('/users', user)
    return data
}
