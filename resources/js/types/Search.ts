import type { User } from './User'

/** Um resultado da busca no Elasticsearch: só os campos indexados, mais a relevância. */
export type UserSearchResult = Pick<User, 'id' | 'name' | 'email'> & { score: number }
