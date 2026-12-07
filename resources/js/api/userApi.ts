import { fetchPage } from './_pagination'
import type { CachedPaginated } from '../types/Paginated'
import type { PageParams } from '../types/api'
import type { User } from '../types/User'

/** GET /users?page=&limit= : diretório de usuários (paginado, com selo do cache). */
export function listUsers(params: PageParams, signal?: AbortSignal): Promise<CachedPaginated<User>> {
    return fetchPage<User>('/users', params, signal)
}
