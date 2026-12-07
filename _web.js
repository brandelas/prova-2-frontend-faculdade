import express from 'express'
import bootstrap from './bootstrap.js'
import router from './routes/web.js'

/** Entrypoint HTTP: Controllers e Middlewares. O Nginx chega aqui pela edge-network. */
bootstrap()

const PORT = 3000
const web = express()

web.disable('x-powered-by')
web.set('trust proxy', true)
web.use(router)

web.listen(PORT, () => console.log(`nodeweb ouvindo na porta ${PORT}`))
