import TokenService from './TokenService.js'
import UserService from './UserService.js'
import EnrollmentService from './EnrollmentService.js'
import { AUTH_COOKIE } from './AuthService.js'
import { HttpError } from '../../utils/httpError.js'
import { parseCookieHeader } from '../../utils/cookies.js'

/**
 * Regras do chat: quem pode conectar (JWT do cookie, igual ao AuthMiddleware)
 * e quem pode entrar e falar numa sala (só quem está matriculado no curso: N×N).
 */

/** Nome da sala do Socket.IO para um curso. */
export const roomOf = (courseId) => `course:${courseId}`

/** Handshake do websocket: lê o auth_token do cabeçalho Cookie. Devolve { userId, userName } ou lança 401. */
async function authenticate(cookieHeader) {
    const { userId, error } = TokenService.verify(parseCookieHeader(cookieHeader)[AUTH_COOKIE])

    if (error) {
        throw new HttpError(401, error)
    }

    const user = await UserService.findById(userId).catch(() => null)

    if (!user) {
        throw new HttpError(401, 'Usuário do token não existe mais')
    }

    return { userId: user.id, userName: user.name }
}

/** Confere a matrícula (N×N) pelo EnrollmentService. Devolve o id do curso como número. */
async function assertEnrolled(userId, courseId) {
    const id = Number(courseId)
    const isEnrolled = await EnrollmentService.isEnrolled(userId, id)

    if (!isEnrolled) {
        throw new HttpError(403, 'Você não está matriculado neste curso')
    }

    return id
}

/** Só fala na sala quem entrou nela (chat:join) e continua matriculado. */
async function assertInRoom(socket, courseId) {
    const id = await assertEnrolled(socket.data.userId, courseId)

    if (!socket.rooms.has(roomOf(id))) {
        throw new HttpError(403, 'Entre na sala (chat:join) antes de enviar')
    }

    return id
}

/** Entra na sala do curso e sai das outras salas de curso (uma sala por vez). */
function switchRoom(socket, courseId) {
    const room = roomOf(courseId)

    const otherRooms = [...socket.rooms].filter((current) => current.startsWith('course:') && current !== room)

    otherRooms.forEach((current) => socket.leave(current))

    socket.join(room)
    return room
}

export default { authenticate, assertEnrolled, assertInRoom, switchRoom }
