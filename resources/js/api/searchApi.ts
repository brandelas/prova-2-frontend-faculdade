import clientApi from './_clientApi'
import type { Paginated } from '../types/Paginated'
import type { PageParams } from '../types/api'
import type { UserSearchResult } from '../types/Search'

/** GET /search/users?q= : busca tolerante a erro de digitação (Elasticsearch). */
export async function searchUsers(text: string, { page, limit }: PageParams, signal?: AbortSignal): Promise<Paginated<UserSearchResult>> {
    const { data } = await clientApi.get<Paginated<UserSearchResult>>('/search/users', { params: { q: text, page, limit }, signal })
    return data
}
