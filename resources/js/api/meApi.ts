import axios from 'axios'
import clientApi from './_clientApi'
import type { User, UserUpdate } from '../types/User'

/** API Contextual: nenhuma função recebe id de usuário; o servidor lê do cookie. */

export async function getMe(signal?: AbortSignal): Promise<User> {
    const { data } = await clientApi.get<User>('/me', { signal })
    return data
}

export async function updateMe(changes: UserUpdate): Promise<User> {
    const { data } = await clientApi.put<User>('/me', changes)
    return data
}

/** POST /me/picture (multipart, campo "picture"). */
export async function uploadMyPicture(file: File): Promise<User> {
    const form = new FormData()
    form.append('picture', file)
    const { data } = await clientApi.post<User>('/me/picture', form)
    return data
}

/**
 * GET /me/picture como blob: <img src> não manda o cookie por Axios, então a tela baixa o arquivo
 * e usa URL.createObjectURL. Sem foto (404) devolve null.
 */
export async function getMyPicture(signal?: AbortSignal): Promise<Blob | null> {
    try {
        const { data } = await clientApi.get<Blob>('/me/picture', { responseType: 'blob', signal })
        return data
    } catch (error: unknown) {
        const isWithoutPicture = axios.isAxiosError(error) && error.response?.status === 404

        if (isWithoutPicture) {
            return null
        }

        throw error
    }
}
