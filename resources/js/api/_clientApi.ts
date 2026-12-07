import axios from 'axios'
import { clearAuthCookie } from '../utils/authCookie'

export const LOGIN_PAGE = '/login'

/**
 * O ÚNICO cliente HTTP do frontend. baseURL "/api" (o Nginx repassa ao nodeweb) e
 * withCredentials: o navegador manda o cookie auth_token sozinho; nada de header manual.
 */
const clientApi = axios.create({
    baseURL: '/api',
    withCredentials: true
})

const isOnLoginPage = (): boolean => window.location.pathname.startsWith(LOGIN_PAGE)

/** Todo 401 (token ausente, inválido ou expirado): apaga o cookie e volta para o login. */
clientApi.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        const isUnauthorized = axios.isAxiosError(error) && error.response?.status === 401

        if (isUnauthorized && !isOnLoginPage()) {
            clearAuthCookie()
            window.location.assign(LOGIN_PAGE)
        }

        return Promise.reject(error)
    }
)

export default clientApi
