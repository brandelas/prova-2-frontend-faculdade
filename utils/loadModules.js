import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Varre uma pasta (e as subpastas) e importa o export default de cada arquivo .js.
 * Base de todos os loaders: o entrypoint não conhece nenhuma unidade; unidade nova = arquivo novo.
 */
export default async function loadModules(folder) {
    const entries = await fs.readdir(folder, { withFileTypes: true })

    const groups = await Promise.all(entries.map(async (entry) => {
        const fullPath = path.join(folder, entry.name)

        if (entry.isDirectory()) {
            return loadModules(fullPath)
        }

        if (!entry.name.endsWith('.js')) {
            return []
        }

        const module = await import(pathToFileURL(fullPath).href)

        if (!module.default) {
            return []
        }

        return [{ file: fullPath, unit: module.default }]
    }))

    return groups.flat()
}

/** Garante que duas unidades não usam o mesmo nome. */
export function assertUniqueNames(kind, loaded) {
    const names = loaded.map(({ unit }) => unit.name)
    const duplicated = names.find((name, index) => names.indexOf(name) !== index)

    if (duplicated) {
        throw new Error(`${kind} duplicado: ${duplicated}`)
    }

    return loaded.map(({ unit }) => unit)
}
