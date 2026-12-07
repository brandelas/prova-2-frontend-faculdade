import { randomUUID } from 'node:crypto'
import MessageModel from '../Models/MessageModel.js'
import UserModel from '../Models/UserModel.js'
import { assertValid, isFilledText } from '../../utils/validation.js'

/**
 * Mensagens do chat (a sala é um curso).
 * - buildLive: monta a mensagem que vai ao vivo para a sala (o Event chama, sem tocar no banco).
 * - save: grava no Postgres (SÓ o SaveMessageJob chama, no worker da fila save-message).
 * - latest: histórico da sala (chat:join e, depois, a Tool do MCP).
 */
export const MAX_CONTENT_LENGTH = 1000
export const HISTORY_LIMIT = 50

/** Formato único que o frontend recebe (ao vivo ou do histórico). key: chave estável para a lista. */
const toChatMessage = ({ key, course_id, user_id, content, created_at, user }) => ({
    key,
    course_id,
    user_id,
    content,
    created_at: new Date(created_at).toISOString(),
    user: { id: user.id, name: user.name }
})

/** Valida o texto e monta a mensagem ao vivo (ainda sem id do banco). */
function buildLive({ courseId, user, content }) {
    const text = typeof content === 'string' ? content.trim() : ''

    assertValid([
        [!isFilledText(text), 'A mensagem não pode ficar vazia'],
        [text.length > MAX_CONTENT_LENGTH, `A mensagem pode ter no máximo ${MAX_CONTENT_LENGTH} caracteres`]
    ])

    return toChatMessage({ key: randomUUID(), course_id: courseId, user_id: user.id, content: text, created_at: new Date(), user })
}

/** O que o SaveMessageJob grava: só as colunas da tabela messages. */
const toRecord = ({ course_id, user_id, content, created_at }) => ({ course_id, user_id, content, created_at })

/** Grava a mensagem (chamado só pelo SaveMessageJob). */
async function save(record) {
    const message = await MessageModel.create(toRecord(record))
    return { id: message.id, course_id: message.course_id }
}

/** Últimas mensagens da sala, da mais antiga para a mais nova. */
async function latest(courseId, limit = HISTORY_LIMIT) {
    const rows = await MessageModel.findAll({
        where: { course_id: courseId },
        include: [{ model: UserModel, as: 'user', attributes: ['id', 'name'] }],
        order: [['created_at', 'DESC'], ['id', 'DESC']],
        limit
    })

    return rows
        .reverse()
        .map((row) => toChatMessage({ ...row.get({ plain: true }), key: `db-${row.id}` }))
}

export default { buildLive, toRecord, save, latest }
