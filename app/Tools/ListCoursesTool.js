import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import CourseService from '../Services/CourseService.js'

export default createTool({
    name: 'listar_cursos',
    description: [
        'Lista os cursos da faculdade em ordem alfabética, paginados: id, nome, descrição e carga horária (workload_hours).',
        'O id de cada curso é o que ultimas_mensagens_da_sala precisa, porque cada curso é uma sala do chat.',
        'Quando usar: perguntas sobre quais cursos existem, carga horária, ou para descobrir o id de um curso pelo nome.',
        'Quando não usar: para procurar pessoas (use buscar_usuarios) ou ler mensagens do chat (use ultimas_mensagens_da_sala).'
    ].join(' '),
    input: {
        pagina: z.number().int().positive().default(1).describe('Página da lista, começando em 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantos cursos por página, de 1 a 50. Padrão: 10.')
    },
    handle: async ({ pagina, limite }) => {
        // Mesmo Service do GET /courses: passa pelo cache Redis (cache-aside)
        const { value, status } = await CourseService.list({ page: pagina, limit: limite, offset: (pagina - 1) * limite })
        return { ...value, cache: status }
    }
})
