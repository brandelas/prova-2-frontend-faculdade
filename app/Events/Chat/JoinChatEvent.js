import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'
import MessageService from '../../Services/MessageService.js'

/** chat:join { courseId }: confere a matrícula (N×N) e entra na sala. Responde com o histórico. */
export default createEvent({
    name: 'chat:join',
    handle: async ({ courseId } = {}, { socket }) => {
        const id = await ChatService.assertEnrolled(socket.data.userId, courseId)
        ChatService.switchRoom(socket, id)

        return { courseId: id, messages: await MessageService.latest(id) }
    }
})
