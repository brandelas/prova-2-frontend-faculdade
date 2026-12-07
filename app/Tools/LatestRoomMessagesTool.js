import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import CourseService from '../Services/CourseService.js'
import MessageService from '../Services/MessageService.js'

export default createTool({
    name: 'ultimas_mensagens_da_sala',
    description: [
        'Lê as últimas mensagens do chat de um curso (cada curso é uma sala), da mais antiga para a mais nova:',
        'autor (id e nome), texto e data. Mensagens enviadas há menos de 1 segundo podem ainda não ter sido gravadas pelo worker.',
        'Quando usar: para resumir ou responder sobre o que a turma de um curso conversou.',
        'Quando não usar: se você ainda não sabe o id do curso (chame listar_cursos antes) ou para procurar pessoas (use buscar_usuarios).'
    ].join(' '),
    input: {
        curso_id: z.number().int().positive().describe('Id do curso (a sala). Descubra com listar_cursos.'),
        limite: z.number().int().min(1).max(50).default(20).describe('Quantas mensagens trazer, de 1 a 50. Padrão: 20.')
    },
    handle: async ({ curso_id, limite }) => {
        const course = await CourseService.findById(curso_id)
        const messages = await MessageService.latest(course.id, limite)

        return {
            curso: { id: course.id, name: course.name },
            total: messages.length,
            mensagens: messages.map(({ user, content, created_at }) => ({ autor: user, texto: content, enviada_em: created_at }))
        }
    }
})
