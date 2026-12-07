import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { listMyCourses } from '../api/enrollmentApi'
import { emitWithAck } from '../api/chatSocket'
import { useAxios } from '../hooks/useAxios'
import { useChatSocket } from '../hooks/useChatSocket'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { Alert } from '../components/Alert'
import { Loading } from '../components/Loading'
import type { ChatMessage } from '../types/Message'
import type { OnlineUser, PresenceNotice, TypingNotice } from '../types/socket'

const TYPING_IDLE_MS = 1500
const TYPING_EXPIRE_MS = 4000
const MAX_LENGTH = 1000

const STATUS_LABEL = { connecting: 'conectando...', connected: 'conectado', disconnected: 'desconectado' } as const

const formatTime = (isoDate: string): string =>
    new Date(isoDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const describeTypists = (names: string[]): string => {
    if (names.length === 0) {
        return ''
    }

    return names.length === 1 ? `${names[0]} está digitando...` : `${names.join(', ')} estão digitando...`
}

/** V9: chat em tempo real por curso. Só aparecem as salas dos cursos em que o usuário está matriculado. */
export function ChatView() {
    const { user } = useCurrentUser()
    const { socket, status, error: socketError } = useChatSocket()
    const { data: courses, error: coursesError, isLoading: isLoadingCourses } = useAxios((signal) => listMyCourses(signal), [])

    const [courseId, setCourseId] = useState<number | null>(null)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [typists, setTypists] = useState<Record<number, string>>({})
    const [text, setText] = useState<string>('')
    const [isJoining, setIsJoining] = useState<boolean>(false)
    const [isSending, setIsSending] = useState<boolean>(false)
    const [error, setError] = useState<string | null>(null)

    const listRef = useRef<HTMLDivElement>(null)
    const typingTimerRef = useRef<number | null>(null)
    const isTypingSentRef = useRef<boolean>(false)
    const expireTimersRef = useRef<Map<number, number>>(new Map())

    const isConnected = status === 'connected'
    const currentCourse = courses?.find(({ id }) => id === courseId) ?? null

    // Primeira sala: o primeiro curso da matrícula
    useEffect(() => {
        if (courseId === null && courses && courses.length > 0) {
            setCourseId(courses[0].id)
        }
    }, [courses, courseId])

    // chat:join a cada troca de sala (e a cada reconexão): o servidor confere a matrícula e manda o histórico
    useEffect(() => {
        if (!socket || !isConnected || courseId === null) {
            return
        }

        const state = { isActive: true }

        const join = async (): Promise<void> => {
            setIsJoining(true)
            setError(null)
            setTypists({})

            try {
                const result = await emitWithAck(socket, 'chat:join', { courseId })

                if (state.isActive) {
                    setMessages(result.messages)
                    setOnline(result.online)
                }
            } catch (joinError: unknown) {
                if (state.isActive) {
                    setMessages([])
                    setOnline([])
                    setError(joinError instanceof Error ? joinError.message : 'Não foi possível entrar na sala')
                }
            } finally {
                if (state.isActive) {
                    setIsJoining(false)
                }
            }
        }

        join()

        return () => {
            state.isActive = false
        }
    }, [socket, isConnected, courseId])

    // Eventos que chegam do servidor (via exchange fanout), só da sala aberta
    useEffect(() => {
        if (!socket) {
            return
        }

        const expireTimers = expireTimersRef.current

        const removeTypist = (userId: number): void => {
            setTypists(({ [userId]: _removed, ...rest }) => rest)
        }

        const handleMessage = (message: ChatMessage): void => {
            if (message.course_id !== courseId) {
                return
            }

            setMessages((current) => [...current, message])
            removeTypist(message.user.id)
        }

        const handleTyping = (notice: TypingNotice): void => {
            const isOtherUser = notice.user.id !== user.id

            if (notice.courseId !== courseId || !isOtherUser) {
                return
            }

            window.clearTimeout(expireTimers.get(notice.user.id))

            if (!notice.isTyping) {
                removeTypist(notice.user.id)
                return
            }

            setTypists((current) => ({ ...current, [notice.user.id]: notice.user.name }))
            expireTimers.set(notice.user.id, window.setTimeout(() => removeTypist(notice.user.id), TYPING_EXPIRE_MS))
        }

        const handlePresence = (notice: PresenceNotice): void => {
            if (notice.courseId === courseId) {
                setOnline(notice.users)
            }
        }

        socket.on('chat:message', handleMessage)
        socket.on('chat:typing', handleTyping)
        socket.on('chat:presence', handlePresence)

        return () => {
            socket.off('chat:message', handleMessage)
            socket.off('chat:typing', handleTyping)
            socket.off('chat:presence', handlePresence)
            expireTimers.forEach((timer) => window.clearTimeout(timer))
            expireTimers.clear()
        }
    }, [socket, courseId, user.id])

    // Rola para a última mensagem
    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
    }, [messages])

    const sendTyping = (isTyping: boolean): void => {
        if (!socket || courseId === null || isTypingSentRef.current === isTyping) {
            return
        }

        isTypingSentRef.current = isTyping
        emitWithAck(socket, 'chat:typing', { courseId, isTyping }).catch(() => undefined)
    }

    const stopTyping = (): void => {
        window.clearTimeout(typingTimerRef.current ?? undefined)
        sendTyping(false)
    }

    const handleTextChange = (event: ChangeEvent<HTMLInputElement>): void => {
        setText(event.target.value)
        sendTyping(true)
        window.clearTimeout(typingTimerRef.current ?? undefined)
        typingTimerRef.current = window.setTimeout(stopTyping, TYPING_IDLE_MS)
    }

    const handleCourseChange = (event: ChangeEvent<HTMLSelectElement>): void => {
        stopTyping()
        setCourseId(Number(event.target.value))
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()
        const content = text.trim()

        if (!socket || courseId === null || content.length === 0) {
            return
        }

        setIsSending(true)
        setError(null)
        stopTyping()

        try {
            await emitWithAck(socket, 'chat:message', { courseId, content })
            setText('')
        } catch (sendError: unknown) {
            setError(sendError instanceof Error ? sendError.message : 'Não foi possível enviar')
        } finally {
            setIsSending(false)
        }
    }

    if (isLoadingCourses) {
        return <section className="card"><Loading label="Carregando seus cursos..." /></section>
    }

    if (coursesError || !courses) {
        return <section className="card"><Alert kind="error" message={coursesError ?? 'Não foi possível carregar seus cursos'} /></section>
    }

    if (courses.length === 0) {
        return (
            <section className="card">
                <h1>Chat</h1>
                <Alert kind="info" message="Você não está matriculado em nenhum curso. Faça a matrícula para entrar no chat da turma." />
                <a className="button" href="/enrollment">Ir para a matrícula</a>
            </section>
        )
    }

    const typingText = describeTypists(Object.values(typists))
    const isSendEnabled = isConnected && !isJoining && !isSending && text.trim().length > 0

    return (
        <section className="card">
            <div className="page-title">
                <h1>Chat {currentCourse ? `· ${currentCourse.name}` : ''}</h1>
                <span className={`badge badge-${status}`} role="status">{STATUS_LABEL[status]}</span>
            </div>

            <Alert kind="error" message={socketError} />
            <Alert kind="error" message={error} />

            <div className="chat">
                <div>
                    <div className="chat-messages" ref={listRef} aria-live="polite">
                        {isJoining && <Loading label="Entrando na sala..." />}
                        {!isJoining && messages.length === 0 && <p className="muted">Nenhuma mensagem ainda. Comece a conversa!</p>}
                        {messages.map(({ key, content, created_at, user: author }) => (
                            <article key={key} className={`chat-message${author.id === user.id ? ' chat-message-mine' : ''}`}>
                                <p className="chat-author">{author.id === user.id ? 'Você' : author.name} · {formatTime(created_at)}</p>
                                <p>{content}</p>
                            </article>
                        ))}
                    </div>

                    <p className="chat-typing">{typingText}</p>

                    <form className="chat-form" onSubmit={handleSubmit}>
                        <input
                            type="text"
                            value={text}
                            onChange={handleTextChange}
                            maxLength={MAX_LENGTH}
                            placeholder={isConnected ? 'Escreva uma mensagem' : 'Aguardando conexão...'}
                            disabled={!isConnected || isJoining}
                            aria-label="Mensagem"
                        />
                        <button type="submit" className="button button-primary" disabled={!isSendEnabled}>{isSending ? 'Enviando...' : 'Enviar'}</button>
                    </form>
                </div>

                <aside className="chat-side">
                    <label className="field">
                        <span className="field-label">Sala (curso)</span>
                        <select value={courseId ?? ''} onChange={handleCourseChange}>
                            {courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                        </select>
                        <span className="muted">Só aparecem os cursos em que você está matriculado.</span>
                    </label>

                    <div>
                        <p className="field-label">Online agora ({online.length})</p>
                        <ul className="chat-online" aria-live="polite">
                            {online.map(({ id, name }) => <li key={id}>{id === user.id ? `${name} (você)` : name}</li>)}
                        </ul>
                    </div>
                </aside>
            </div>
        </section>
    )
}
