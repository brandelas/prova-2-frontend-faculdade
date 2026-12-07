import type { User } from './User'

/** Mensagem do chat (a sala é um curso). */
export interface Message {
    id: number
    course_id: number
    user_id: number
    content: string
    created_at: string
    user: Pick<User, 'id' | 'name'>
}
