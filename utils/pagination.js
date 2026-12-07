const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

const toPositiveInt = (value, fallback) => {
    const number = Number.parseInt(String(value ?? ''), 10)
    return Number.isInteger(number) && number > 0 ? number : fallback
}

/** Lê ?page= e ?limit= com valores padrão e teto para o limit. */
export function parsePagination(query = {}) {
    const page = toPositiveInt(query.page, 1)
    const limit = Math.min(toPositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT)

    return { page, limit, offset: (page - 1) * limit }
}

/** Formato paginado da API: next é o número da próxima página ou null. */
export function toPaginated({ page, limit }, total, data) {
    const isNextAvailable = page * limit < total
    return { page, limit, total, next: isNextAvailable ? page + 1 : null, data }
}
