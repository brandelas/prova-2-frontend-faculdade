import { useEffect, useState } from 'react'
import { createChatSocket } from '../api/chatSocket'
import type { ChatSocket } from '../api/chatSocket'
import { LOGIN_PAGE } from '../api/_clientApi'
import { clearAuthCookie } from '../utils/authCookie'

export type SocketStatus = 'connecting' | 'connected' | 'disconnected'

export interface UseChatSocketResult {
    socket: ChatSocket | null
    status: SocketStatus
    error: string | null
}

/** O servidor recusa o handshake com data.status = 401 quando o token é ausente, inválido ou expirado. */
const isUnauthorized = (error: Error): boolean => {
    const data: unknown = 'data' in error ? error.data : null
    return typeof data === 'object' && data !== null && 'status' in data && data.status === 401
}

/**
 * Abre o socket do chat enquanto a tela está montada e fecha na saída (cleanup do efeito).
 * Token recusado no handshake: mesmo tratamento do 401 da API (apaga o cookie e volta ao login).
 */
export function useChatSocket(): UseChatSocketResult {
    const [socket, setSocket] = useState<ChatSocket | null>(null)
    const [status, setStatus] = useState<SocketStatus>('connecting')
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const chatSocket = createChatSocket()

        const handleConnect = (): void => {
            setStatus('connected')
            setError(null)
        }

        const handleDisconnect = (): void => setStatus('disconnected')

        const handleConnectError = (connectError: Error): void => {
            if (isUnauthorized(connectError)) {
                clearAuthCookie()
                window.location.assign(LOGIN_PAGE)
                return
            }

            setStatus('disconnected')
            setError(`Sem conexão com o chat: ${connectError.message}. Tentando de novo...`)
        }

        chatSocket.on('connect', handleConnect)
        chatSocket.on('disconnect', handleDisconnect)
        chatSocket.on('connect_error', handleConnectError)
        chatSocket.connect()
        setSocket(chatSocket)

        return () => {
            chatSocket.off('connect', handleConnect)
            chatSocket.off('disconnect', handleDisconnect)
            chatSocket.off('connect_error', handleConnectError)
            chatSocket.disconnect()
        }
    }, [])

    return { socket, status, error }
}
