import type { ChatMessage } from './Message'
import type { User } from './User'

/** Resposta (ack) de todo Event: sucesso com os dados ou erro com a mensagem. */
export type Ack<T> = { ok: true; data: T } | { ok: false; error: string }

export interface JoinPayload {
    courseId: number
}

/** Quem está online numa sala. */
export type OnlineUser = Pick<User, 'id' | 'name'>

export interface JoinResult {
    courseId: number
    messages: ChatMessage[]
    online: OnlineUser[]
}

/** Lista de online que o servidor manda à sala a cada entrada e saída. */
export interface PresenceNotice {
    courseId: number
    users: OnlineUser[]
}

export interface SendMessagePayload {
    courseId: number
    content: string
}

export interface TypingPayload {
    courseId: number
    isTyping: boolean
}

/** O que o servidor avisa sobre quem está digitando. */
export interface TypingNotice extends TypingPayload {
    user: Pick<User, 'id' | 'name'>
}

/** Eventos que o NAVEGADOR envia (os Events de app/Events/Chat). */
export interface ClientToServerEvents {
    'chat:join': (payload: JoinPayload, ack: (response: Ack<JoinResult>) => void) => void
    'chat:message': (payload: SendMessagePayload, ack: (response: Ack<{ key: string }>) => void) => void
    'chat:typing': (payload: TypingPayload, ack: (response: Ack<null>) => void) => void
}

/** Eventos que o SERVIDOR entrega à sala (vindos do exchange fanout). */
export interface ServerToClientEvents {
    'chat:message': (message: ChatMessage) => void
    'chat:typing': (notice: TypingNotice) => void
    'chat:presence': (notice: PresenceNotice) => void
}
