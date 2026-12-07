/** Formato paginado da API: next é o número da próxima página ou null. */
export interface Paginated<T> {
    page: number
    limit: number
    total: number
    next: number | null
    data: T[]
}

/** Paginado com o selo do cache Redis (header X-Cache). */
export type CacheStatus = 'HIT' | 'MISS'

export interface CachedPaginated<T> extends Paginated<T> {
    cache: CacheStatus | null
}
