const SNAKE_CASE_PATTERN = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/

/**
 * Fábrica de Tool (unidade do entrypoint _mcp.js).
 * name: snake_case, é o que a IA chama.
 * description: o "prompt" da Tool; precisa dizer quando usar E quando NÃO usar.
 * input: objeto de schemas zod, cada argumento com .describe().
 * handle(args): chama um Service e devolve um objeto (nunca com senha).
 */
export function createTool({ name, description, input = {}, handle }) {
    if (!name || typeof name !== 'string' || !SNAKE_CASE_PATTERN.test(name)) {
        throw new Error(`Tool precisa receber um name em snake_case (recebido: ${name}).`)
    }

    if (!description || typeof description !== 'string') {
        throw new Error(`Tool ${name} precisa de uma description: é ela que a IA lê para escolher a Tool.`)
    }

    if (!/quando n[aã]o usar/i.test(description)) {
        throw new Error(`A description da Tool ${name} precisa dizer quando NÃO usar.`)
    }

    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
        throw new Error(`Tool ${name}: input precisa ser um objeto de schemas.`)
    }

    const argumentWithoutDescription = Object.entries(input).find(([, schema]) => !schema?.description)

    if (argumentWithoutDescription) {
        throw new Error(`Tool ${name}: o argumento ${argumentWithoutDescription[0]} precisa de .describe().`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Tool ${name} precisa receber um handle(args) válido.`)
    }

    return Object.freeze({ name, description, input, handle })
}
