import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'
import MessageService from '../../Services/MessageService.js'

/**
 * chat:join { courseId }: confere a matrícula (N×N) pelo Service e entra na sala.
 * Todos da sala recebem a nova lista de quem está online (chat:presence); quem entrou recebe o histórico no ack.
 */
export default createEvent({
    name: 'chat:join',
    handle: async ({ courseId } = {}, { socket, notify }) => {
        const id = await ChatService.assertEnrolled(socket.data.userId, courseId)
        const leftCourseIds = await ChatService.joinRoom(socket, id)
        const presence = await ChatService.presenceOf(id)

        await Promise.all([
            notify(id, 'chat:presence', presence),
            ...leftCourseIds.map(async (leftId) => notify(leftId, 'chat:presence', await ChatService.presenceOf(leftId)))
        ])

        return { courseId: id, messages: await MessageService.latest(id), online: presence.users }
    }
})
