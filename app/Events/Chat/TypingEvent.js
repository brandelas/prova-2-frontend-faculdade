import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'

/** chat:typing { courseId, isTyping }: avisa a sala que alguém está (ou parou de) digitar. Nada é gravado. */
export default createEvent({
    name: 'chat:typing',
    handle: async ({ courseId, isTyping } = {}, { socket, notify }) => {
        const id = await ChatService.assertInRoom(socket, courseId)

        await notify(id, 'chat:typing', {
            courseId: id,
            user: { id: socket.data.userId, name: socket.data.userName },
            isTyping: Boolean(isTyping)
        })

        return null
    }
})
