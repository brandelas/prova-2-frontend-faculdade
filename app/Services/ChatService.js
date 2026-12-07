import TokenService from './TokenService.js'
import UserService from './UserService.js'
import EnrollmentService from './EnrollmentService.js'
import ChatPresenceService from './ChatPresenceService.js'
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

const courseIdOf = (room) => Number(room.slice('course:'.length))

/** Ids das salas de curso em que o socket está. */
const courseRoomsOf = (socket) => [...socket.rooms].filter((room) => room.startsWith('course:')).map(courseIdOf)

/** Sai das salas de curso (presença incluída). Devolve os ids das salas que mudaram de lista de online. */
async function leaveRooms(socket, exceptCourseId = 0) {
    const courseIds = courseRoomsOf(socket).filter((id) => id !== exceptCourseId)

    await Promise.all(courseIds.map(async (id) => {
        socket.leave(roomOf(id))
        await ChatPresenceService.leave(id, socket.data.userId)
    }))

    return courseIds
}

/**
 * Entra na sala do curso (uma sala por vez: sai das outras) e marca a pessoa como online.
 * Devolve os ids das salas que deixou, para avisá-las da nova lista de online.
 */
async function joinRoom(socket, courseId) {
    const isAlreadyInRoom = socket.rooms.has(roomOf(courseId))
    const leftCourseIds = await leaveRooms(socket, courseId)

    if (!isAlreadyInRoom) {
        socket.join(roomOf(courseId))
        await ChatPresenceService.join(courseId, { id: socket.data.userId, name: socket.data.userName })
    }

    return leftCourseIds
}

/** O que vai para a sala no evento chat:presence. */
async function presenceOf(courseId) {
    return { courseId, users: await ChatPresenceService.list(courseId) }
}

export default { authenticate, assertEnrolled, assertInRoom, joinRoom, leaveRooms, presenceOf }
