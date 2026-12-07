import loadModules, { assertUniqueNames } from './loadModules.js'

/**
 * Lê app/Jobs e devolve o mapa nome → Job só da fila pedida.
 * O worker de uma fila só conhece os Jobs dela; Job novo = arquivo novo.
 */
export default async function loadJobs(jobsPath, queue) {
    const jobs = assertUniqueNames('Job', await loadModules(jobsPath))

    return Object.fromEntries(
        jobs.filter((job) => job.queue === queue).map((job) => [job.name, job])
    )
}
