import initRelations from './database/relations.js'

/** Preparação comum a todos os entrypoints (relações dos Models). */
export default function bootstrap() {
    initRelations()
}
