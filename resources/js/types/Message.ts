import type { User } from './User'

/** Mensagem do chat como está no banco (a sala é um curso). */
export interface Message {
    id: number
    course_id: number
    user_id: number
    content: string
    created_at: string
    user: Pick<User, 'id' | 'name'>
}

/**
 * Mensagem como o websocket entrega: ao vivo ela ainda não tem id do banco (quem grava é o worker),
 * então a lista usa uma key estável (uuid ao vivo, "db-<id>" no histórico).
 */
export type ChatMessage = Omit<Message, 'id'> & { key: string }
