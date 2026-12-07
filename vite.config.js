import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const RESOURCES = path.resolve(import.meta.dirname, 'resources')

/** Uma entrada por view: todo .html da raiz de resources/ (login.html, users.html, ...) */
const views = Object.fromEntries(
    fs.readdirSync(RESOURCES)
        .filter((file) => file.endsWith('.html'))
        .map((file) => [path.basename(file, '.html'), path.join(RESOURCES, file)])
)

export default defineConfig({
    root: 'resources',
    plugins: [react()],
    build: {
        // Saída em public/: no Docker é o public-volume, que o Nginx serve somente leitura
        outDir: '../public',
        emptyOutDir: true,
        rollupOptions: { input: views }
    },
    // Modo de desenvolvimento (container de HMR, separado do build)
    server: {
        host: true,
        port: 5173,
        strictPort: true,
        proxy: {
            '/api': {
                target: process.env.API_PROXY_TARGET ?? 'http://nodeweb_host:3000',
                rewrite: (url) => url.replace(/^\/api/, '')
            },
            // Websocket do chat: o HMR também repassa o /socket.io/ (com upgrade) ao nodewebsocket
            '/socket.io': {
                target: process.env.WS_PROXY_TARGET ?? 'http://nodewebsocket_host:3001',
                ws: true
            }
        }
    }
})
