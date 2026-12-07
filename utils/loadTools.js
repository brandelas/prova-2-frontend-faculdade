import loadModules, { assertUniqueNames } from './loadModules.js'

/** Lê app/Tools e devolve a lista de Tools. Tool nova = arquivo novo. */
export default async function loadTools(toolsPath) {
    return assertUniqueNames('Tool', await loadModules(toolsPath))
}
