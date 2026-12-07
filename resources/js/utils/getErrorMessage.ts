import axios from 'axios'
import type { ApiErrorBody } from '../types/api'

const isApiErrorBody = (value: unknown): value is ApiErrorBody =>
    typeof value === 'object' && value !== null && typeof (value as { error?: unknown }).error === 'string'

/** Transforma qualquer erro (Axios, rede, código) numa mensagem legível para a tela. */
export function getErrorMessage(error: unknown): string {
    if (!axios.isAxiosError(error)) {
        return error instanceof Error ? error.message : 'Erro inesperado'
    }

    if (!error.response) {
        return 'Sem conexão com o servidor. Tente de novo.'
    }

    const body: unknown = error.response.data

    if (!isApiErrorBody(body)) {
        return `Erro ${error.response.status}`
    }

    const details = body.details?.length ? `: ${body.details.join('; ')}` : ''
    return `${body.error}${details}`
}

/** Requisição cancelada (o componente saiu da tela): não é erro para mostrar. */
export const isCanceled = (error: unknown): boolean => axios.isCancel(error)
