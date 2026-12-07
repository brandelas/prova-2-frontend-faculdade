import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'
import MessageService from '../../Services/MessageService.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'

/**
 * chat:message { courseId, content }: valida, despacha o SaveMessageJob (quem grava é o worker)
 * e publica no exchange fanout: TODO servidor websocket entrega à sala.
 */
export default createEvent({
    name: 'chat:message',
    handle: async ({ courseId, content } = {}, { socket, notify }) => {
        const id = await ChatService.assertInRoom(socket, courseId)
        const message = MessageService.buildLive({ courseId: id, user: { id: socket.data.userId, name: socket.data.userName }, content })

        await SaveMessageJob.dispatch(MessageService.toRecord(message))
        await notify(id, 'chat:message', message)

        return { key: message.key }
    }
})
