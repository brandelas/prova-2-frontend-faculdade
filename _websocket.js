import http from 'node:http'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { Server } from 'socket.io'
import bootstrap from './bootstrap.js'
import rabbit from './database/connections/rabbit.js'
import loadEvents from './utils/loadEvents.js'
import { isHttpError } from './utils/httpError.js'
import ChatService, { roomOf } from './app/Services/ChatService.js'
import { renderMetrics } from './utils/metrics.js'

/**
 * Entrypoint do websocket: node _websocket.js --exchange=chat --port=3001
 * Socket.IO + Events (o loader varre app/Events). O Nginx repassa /socket.io/ para cá pela edge-network.
 *
 * Fluxo de uma mensagem:
 *   navegador --chat:message--> Event --notify--> exchange fanout "chat" --> fila dinâmica de CADA servidor
 *   --> io.to(sala).emit(...) --> navegadores da sala.   (em paralelo: SaveMessageJob --> fila save-message --> worker --> Postgres)
 */
bootstrap()

const { values } = parseArgs({
    options: {
        exchange: { type: 'string', default: 'chat' },
        port: { type: 'string', default: '3001' }
    }
})

const EXCHANGE = values.exchange
const PORT = Number(values.port)

const events = await loadEvents(path.join(import.meta.dirname, 'app', 'Events'))

/** Fora do /socket.io/: só o GET /metrics (Prometheus, pela data-network; o Nginx só repassa /socket.io/). */
const httpServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/metrics') {
        const { contentType, body } = await renderMetrics()
        response.writeHead(200, { 'Content-Type': contentType })
        response.end(body)
        return
    }

    response.writeHead(404, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify({ error: 'Rota não encontrada' }))
})

const io = new Server(httpServer, { serveClient: false })

/** Handshake: o mesmo JWT do cookie auth_token (SameSite=Strict, mesma origem pelo Nginx). Sem token válido, sem conexão. */
io.use(async (socket, next) => {
    try {
        const { userId, userName } = await ChatService.authenticate(socket.handshake.headers.cookie)
        socket.data.userId = userId
        socket.data.userName = userName
        return next()
    } catch (error) {
        const refusal = new Error(isHttpError(error) ? error.message : 'Não foi possível autenticar')
        refusal.data = { status: isHttpError(error) ? error.status : 500 }
        return next(refusal)
    }
})

/** Publica no exchange fanout; quem entrega à sala é o subscribe abaixo (em todo servidor websocket). */
const notify = (courseId, event, data) => rabbit.notify(EXCHANGE, event, { courseId, data })

const queue = await rabbit.subscribe(EXCHANGE, (event, { courseId, data }) => {
    io.to(roomOf(courseId)).emit(event, data)
})

/** Liga cada Event ao socket. O retorno do handle vai no ack; HttpError vira { ok: false, error }. */
function bindEvent(socket, event) {
    socket.on(event.name, async (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => undefined

        try {
            const data = await event.handle(payload ?? {}, { socket, notify })
            reply({ ok: true, data: data ?? null })
        } catch (error) {
            const isExpected = isHttpError(error)

            if (!isExpected) {
                console.error(`[ws] ${event.name} falhou:`, error)
            }

            reply({ ok: false, error: isExpected ? [error.message, ...(error.details ?? [])].join(': ') : 'Erro interno do servidor' })
        }
    })
}

io.on('connection', (socket) => {
    console.log(`[ws] conectou usuário ${socket.data.userId} (${socket.id})`)
    events.forEach((event) => bindEvent(socket, event))
    // Ao cair (fechou a aba, perdeu a rede), sai das salas e avisa a nova lista de online
    socket.on('disconnecting', async () => {
        const courseIds = await ChatService.leaveRooms(socket)
        await Promise.all(courseIds.map(async (id) => notify(id, 'chat:presence', await ChatService.presenceOf(id))))
    })
    socket.on('disconnect', (reason) => console.log(`[ws] desconectou usuário ${socket.data.userId} (${reason})`))
})

httpServer.listen(PORT, () => {
    console.log(`nodewebsocket ouvindo na porta ${PORT}; exchange "${EXCHANGE}" na fila dinâmica ${queue}; Events: ${events.map(({ name }) => name).join(', ')}`)
})
