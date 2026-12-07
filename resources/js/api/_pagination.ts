import type { AxiosResponse } from 'axios'
import clientApi from './_clientApi'
import type { CacheStatus, CachedPaginated, Paginated } from '../types/Paginated'
import type { PageParams } from '../types/api'

/** Lê o header X-Cache (HIT ou MISS) que a API devolve nas listagens com cache Redis. */
export function readCacheStatus(response: AxiosResponse): CacheStatus | null {
    const value = String(response.headers['x-cache'] ?? '').toUpperCase()
    return value === 'HIT' || value === 'MISS' ? value : null
}

/** GET paginado genérico: devolve a página tipada com o selo do cache. */
export async function fetchPage<T>(url: string, { page, limit }: PageParams, signal?: AbortSignal): Promise<CachedPaginated<T>> {
    const response = await clientApi.get<Paginated<T>>(url, { params: { page, limit }, signal })
    return { ...response.data, cache: readCacheStatus(response) }
}
