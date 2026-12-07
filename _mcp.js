import path from 'node:path'
import { parseArgs } from 'node:util'
import express from 'express'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import bootstrap from './bootstrap.js'
import loadTools from './utils/loadTools.js'
import { isHttpError } from './utils/httpError.js'

/**
 * Entrypoint MCP: node _mcp.js --transport=http --port=3003   (ou --transport=stdio)
 * Expõe as Tools de app/Tools para uma IA (Claude, Cursor...). Cada Tool é fina: valida pelo zod e chama um Service.
 * HTTP: a IA conecta em http://localhost:<MCP_PORT>/mcp (Streamable HTTP, sem sessão).
 */
bootstrap()

const { values } = parseArgs({
    options: {
        transport: { type: 'string', default: 'http' },
        port: { type: 'string', default: '3003' }
    }
})

const tools = await loadTools(path.join(import.meta.dirname, 'app', 'Tools'))

const toText = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] })

/** Erro de regra (HttpError) vai para a IA como mensagem; o resto vira erro genérico com log. */
function toError(tool, error) {
    if (!isHttpError(error)) {
        console.error(`[mcp] ${tool.name} falhou:`, error)
    }

    const message = isHttpError(error) ? [error.message, ...(error.details ?? [])].join(': ') : 'Erro interno ao executar a Tool'
    return { isError: true, content: [{ type: 'text', text: message }] }
}

/** Um servidor MCP com todas as Tools registradas (o SDK valida os argumentos pelo zod). */
function createServer() {
    const server = new McpServer({ name: 'faculdade-mcp', version: '1.0.0' })

    tools.forEach((tool) => {
        server.registerTool(tool.name, { description: tool.description, inputSchema: tool.input }, async (args) => {
            const startedAt = Date.now()

            try {
                const result = await tool.handle(args)
                console.error(`[mcp] ${tool.name} OK em ${Date.now() - startedAt}ms ${JSON.stringify(args)}`)
                return toText(result)
            } catch (error) {
                return toError(tool, error)
            }
        })
    })

    return server
}

async function startStdio() {
    await createServer().connect(new StdioServerTransport())
    console.error(`MCP (stdio) pronto com as Tools: ${tools.map(({ name }) => name).join(', ')}`)
}

function startHttp(port) {
    const app = express()
    app.use(express.json())

    // Sem sessão: cada POST cria um servidor e um transporte, e os dois fecham com a resposta
    app.post('/mcp', async (request, response) => {
        const server = createServer()
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })

        response.on('close', () => {
            transport.close()
            server.close()
        })

        try {
            await server.connect(transport)
            await transport.handleRequest(request, response, request.body)
        } catch (error) {
            console.error('[mcp] erro na requisição:', error)

            if (!response.headersSent) {
                response.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Erro interno' }, id: null })
            }
        }
    })

    const notAllowed = (request, response) =>
        response.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Método não permitido: use POST /mcp' }, id: null })

    app.get('/mcp', notAllowed)
    app.delete('/mcp', notAllowed)

    app.listen(port, () => {
        console.log(`nodemcp ouvindo em http://0.0.0.0:${port}/mcp com as Tools: ${tools.map(({ name }) => name).join(', ')}`)
    })
}

if (values.transport === 'stdio') {
    await startStdio()
}

if (values.transport === 'http') {
    startHttp(Number(values.port))
}

if (!['stdio', 'http'].includes(values.transport)) {
    console.error('Uso: node _mcp.js --transport=http --port=3003 | --transport=stdio')
    process.exit(1)
}
