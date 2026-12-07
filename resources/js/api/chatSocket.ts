import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import type { Ack, ClientToServerEvents, ServerToClientEvents } from '../types/socket'

export type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

/** Dados do ack de um evento, tirados do próprio tipo ClientToServerEvents. */
export type AckData<E extends keyof ClientToServerEvents> =
    Parameters<Parameters<ClientToServerEvents[E]>[1]>[0] extends Ack<infer T> ? T : never

const ACK_TIMEOUT_MS = 5000

/**
 * Socket tipado do chat. Mesma origem: o Nginx (ou o Vite no HMR) repassa /socket.io/ ao nodewebsocket,
 * e o navegador manda o cookie auth_token sozinho no handshake. O token nunca passa pelo JavaScript.
 */
export function createChatSocket(): ChatSocket {
    return io({ path: '/socket.io', withCredentials: true, autoConnect: false })
}

/** Envia um evento e espera o ack: devolve os dados ou lança o erro do servidor (generic por evento). */
export async function emitWithAck<E extends keyof ClientToServerEvents>(
    socket: ChatSocket,
    event: E,
    payload: Parameters<ClientToServerEvents[E]>[0]
): Promise<AckData<E>> {
    // O tipo do Socket.IO não resolve emitWithAck com um E genérico; a assinatura abaixo é a mesma, já resolvida
    const timed = socket.timeout(ACK_TIMEOUT_MS)
    const send = timed.emitWithAck.bind(timed) as unknown as (name: E, data: typeof payload) => Promise<Ack<AckData<E>>>
    const response = await send(event, payload)

    if (!response.ok) {
        throw new Error(response.error)
    }

    return response.data
}
