/** Corpo de erro que a API devolve. */
export interface ApiErrorBody {
    error: string
    details?: string[]
}

/** Parâmetros de paginação aceitos pelas listagens. */
export interface PageParams {
    page: number
    limit: number
}
