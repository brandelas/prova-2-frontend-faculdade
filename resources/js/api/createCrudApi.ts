import clientApi from './_clientApi'
import { fetchPage } from './_pagination'
import type { CachedPaginated } from '../types/Paginated'
import type { PageParams } from '../types/api'

/** As 5 operações de um recurso REST, tipadas pela entidade, pelo corpo de criação e pelo de edição. */
export interface CrudApi<T, TCreate, TUpdate> {
    list: (params: PageParams, signal?: AbortSignal) => Promise<CachedPaginated<T>>
    get: (id: number, signal?: AbortSignal) => Promise<T>
    create: (body: TCreate) => Promise<T>
    update: (id: number, body: TUpdate) => Promise<T>
    remove: (id: number) => Promise<void>
}

/**
 * Fábrica genérica de API de CRUD: um recurso ("courses") vira as 5 funções tipadas.
 * Ex.: createCrudApi<Course, CourseCreate, CourseUpdate>('courses')
 */
export function createCrudApi<T, TCreate, TUpdate = Partial<TCreate>>(resource: string): CrudApi<T, TCreate, TUpdate> {
    const url = `/${resource}`

    return {
        list: (params, signal) => fetchPage<T>(url, params, signal),

        get: async (id, signal) => {
            const { data } = await clientApi.get<T>(`${url}/${id}`, { signal })
            return data
        },

        create: async (body) => {
            const { data } = await clientApi.post<T>(url, body)
            return data
        },

        update: async (id, body) => {
            const { data } = await clientApi.put<T>(`${url}/${id}`, body)
            return data
        },

        remove: async (id) => {
            await clientApi.delete(`${url}/${id}`)
        }
    }
}
