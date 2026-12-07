import loadModules, { assertUniqueNames } from './loadModules.js'

/** Lê app/Events (e as subpastas por domínio, como Chat/) e devolve a lista de Events. */
export default async function loadEvents(eventsPath) {
    return assertUniqueNames('Event', await loadModules(eventsPath))
}
