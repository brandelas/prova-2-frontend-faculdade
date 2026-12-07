import { createJob } from '../../utils/job.js'
import MessageService from '../Services/MessageService.js'

/** Grava no Postgres a mensagem que o chat:message já entregou ao vivo. Roda no worker da fila save-message. */
export default createJob({
    name: 'SaveMessageJob',
    queue: 'save-message',
    handle: (payload) => MessageService.save(payload)
})
