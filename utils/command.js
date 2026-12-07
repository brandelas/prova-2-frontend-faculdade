/**
 * Fábrica de Command (unidade do entrypoint _command.js).
 * name: o que se digita no terminal (node _command.js migrate). handle(options): faz o trabalho.
 */
export function createCommand({ name, description, options = [], handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Command precisa receber um name válido.')
    }

    if (!description || typeof description !== 'string') {
        throw new Error(`Command ${name} precisa de uma description.`)
    }

    if (!Array.isArray(options)) {
        throw new Error(`Command ${name}: options precisa ser uma lista.`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Command ${name} precisa receber um handle(options) válido.`)
    }

    return Object.freeze({ name, description, options, handle })
}
