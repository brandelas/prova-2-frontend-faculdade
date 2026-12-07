/** Usuário como a API devolve (nunca traz a senha). */
export interface User {
    id: number
    name: string
    email: string
    picture: string | null
    created_at: string
    updated_at: string
}

/** Corpo do cadastro (POST /users): sai do Model, mais a senha. */
export type UserCreate = Pick<User, 'name' | 'email'> & { password: string }

/** Corpo da edição do próprio perfil (PUT /me): tudo opcional. */
export type UserUpdate = Partial<UserCreate>

/** Corpo do login (POST /login). */
export type LoginCredentials = Pick<UserCreate, 'email' | 'password'>

/** Resposta do login: o token NÃO vem aqui, vai no cookie auth_token. */
export interface LoginResponse {
    user: User
    expiresIn: number
}
