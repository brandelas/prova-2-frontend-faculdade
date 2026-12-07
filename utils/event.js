const EVENT_NAME_PATTERN = /^[a-z]+:[a-z]+$/

/**
 * Fábrica de Event (unidade do entrypoint _websocket.js).
 * name: o nome que viaja pelo Socket.IO (ex.: chat:message).
 * handle(payload, { socket, notify }): o Event só enxerga o socket de quem enviou e o notify(courseId, evento, dados),
 * que publica no exchange fanout (todo servidor websocket entrega à sala). Nunca grava no banco: o trabalho pesado vira Job.
 * O que o handle devolve vai no ack: { ok: true, data }; erro vira { ok: false, error }.
 */
export function createEvent({ name, handle }) {
    if (!name || typeof name !== 'string' || !EVENT_NAME_PATTERN.test(name)) {
        throw new Error(`Event precisa receber um name válido no formato dominio:acao (recebido: ${name}).`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Event ${name} precisa receber um handle(payload, context) válido.`)
    }

    return Object.freeze({ name, handle })
}
