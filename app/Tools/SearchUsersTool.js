import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import UserIndexService from '../Services/UserIndexService.js'

export default createTool({
    name: 'buscar_usuarios',
    description: [
        'Busca pessoas (alunos e professores) da faculdade pelo nome ou e-mail, no Elasticsearch.',
        'Tolera erro de digitação e acento: "elisa" ou "brandao" acham "Eloísa Brandão".',
        'Devolve page, limit, total, next e data (id, name, email, score de relevância). Nunca devolve senha.',
        'Quando usar: a pergunta cita uma pessoa pelo nome ou e-mail, ou pede para achar alguém.',
        'Quando não usar: para listar cursos (use listar_cursos) ou ler conversas do chat (use ultimas_mensagens_da_sala).'
    ].join(' '),
    input: {
        texto: z.string().min(1).describe('Nome, parte do nome ou e-mail da pessoa procurada. Ex.: "juliana", "teste@faculdade.com".'),
        pagina: z.number().int().positive().default(1).describe('Página do resultado, começando em 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas pessoas por página, de 1 a 50. Padrão: 10.')
    },
    handle: ({ texto, pagina, limite }) =>
        UserIndexService.search(texto, { page: pagina, limit: limite, offset: (pagina - 1) * limite })
})
