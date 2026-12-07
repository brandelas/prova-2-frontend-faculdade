import { Command } from 'commander'
import path from 'node:path'
import bootstrap from './bootstrap.js'
import loadCommands from './utils/loadCommands.js'

/**
 * Entrypoint de terminal: docker compose run --rm nodecommand-container <command>
 * Não conhece nenhum Command: o loader varre app/Commands.
 */
bootstrap()

const program = new Command()
    .name('command')
    .description('Commands da aplicação (migrate, seed, reindex...)')

await loadCommands(path.join(import.meta.dirname, 'app', 'Commands'), program)

await program.parseAsync(process.argv)
