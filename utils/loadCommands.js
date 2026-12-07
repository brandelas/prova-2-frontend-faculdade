import loadModules, { assertUniqueNames } from './loadModules.js'

/** Lê app/Commands e registra cada Command no programa (commander). */
export default async function loadCommands(commandsPath, program) {
    const commands = assertUniqueNames('Command', await loadModules(commandsPath))

    commands.forEach((definition) => {
        const command = program.command(definition.name).description(definition.description)

        definition.options.forEach((option) => command.option(...option))

        command.action(async (options) => {
            try {
                await definition.handle(options ?? {})
                process.exit(0)
            } catch (error) {
                console.error(error)
                process.exit(1)
            }
        })
    })

    return commands
}
