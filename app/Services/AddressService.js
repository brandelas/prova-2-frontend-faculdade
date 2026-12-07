import AddressModel from '../Models/AddressModel.js'
import { HttpError } from '../../utils/httpError.js'
import { assertValid, isFilledText, toId } from '../../utils/validation.js'

const ZIP_CODE_PATTERN = /^\d{5}-?\d{3}$/
const STATE_PATTERN = /^[A-Za-z]{2}$/
const FIELDS = ['street', 'number', 'city', 'state', 'zip_code']

/** Valida o corpo; isPartial = edição (só os campos enviados). */
function validate(data, isPartial) {
    const isMissing = (field) => !isPartial && data[field] === undefined
    const isSentInvalid = (field, isInvalid) => data[field] !== undefined && isInvalid(data[field])

    assertValid([
        ...FIELDS.map((field) => [isMissing(field), `${field} é obrigatório`]),
        [isSentInvalid('street', (value) => !isFilledText(value)), 'street não pode ficar vazio'],
        [isSentInvalid('number', (value) => !isFilledText(String(value))), 'number não pode ficar vazio'],
        [isSentInvalid('city', (value) => !isFilledText(value)), 'city não pode ficar vazio'],
        [isSentInvalid('state', (value) => !STATE_PATTERN.test(String(value))), 'state precisa ser a sigla da UF (2 letras)'],
        [isSentInvalid('zip_code', (value) => !ZIP_CODE_PATTERN.test(String(value))), 'zip_code precisa estar no formato 00000-000']
    ])
}

/** Só os campos conhecidos; o dono (user_id) NUNCA vem do corpo. */
const pickFields = (data) => Object.fromEntries(
    FIELDS.filter((field) => data[field] !== undefined)
        .map((field) => [field, field === 'state' ? String(data[field]).toUpperCase() : String(data[field]).trim()])
)

/** Busca o endereço SÓ entre os do usuário: o de outro usuário responde 404, como se não existisse. */
async function findOwned(userId, id) {
    const address = await AddressModel.findOne({ where: { id: toId(id, 'Endereço não encontrado'), user_id: userId } })

    if (!address) {
        throw new HttpError(404, 'Endereço não encontrado')
    }

    return address
}

async function listByUser(userId) {
    return AddressModel.findAll({ where: { user_id: userId }, order: [['id', 'ASC']] })
}

async function findByUser(userId, id) {
    return findOwned(userId, id)
}

async function create(userId, data) {
    validate(data ?? {}, false)
    return AddressModel.create({ ...pickFields(data), user_id: userId })
}

async function update(userId, id, data) {
    validate(data ?? {}, true)
    const address = await findOwned(userId, id)
    return address.update(pickFields(data))
}

async function remove(userId, id) {
    const address = await findOwned(userId, id)
    await address.destroy()
}

export default { listByUser, findByUser, create, update, remove }
