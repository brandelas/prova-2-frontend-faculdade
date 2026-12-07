import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import sequelize from '../../database/connections/sequelize.js'

const MIGRATIONS_PATH = path.resolve(import.meta.dirname, '..', '..', 'database', 'migrations')

async function ensureMigrationsTable() {
    await sequelize.query(`
        CREATE TABLE IF NOT EXISTS migrations (
            id SERIAL PRIMARY KEY,
            name TEXT UNIQUE NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `)
}

async function listPending() {
    const files = (await fs.readdir(MIGRATIONS_PATH)).filter((file) => file.endsWith('.js')).sort()
    const [rows] = await sequelize.query('SELECT name FROM migrations')
    const executed = new Set(rows.map(({ name }) => name))

    return files.filter((file) => !executed.has(file))
}

/** Roda uma migration dentro de uma transação: ou cria tudo e registra, ou não muda nada. */
async function runOne(file) {
    const migration = await import(pathToFileURL(path.join(MIGRATIONS_PATH, file)).href)

    if (typeof migration.up !== 'function') {
        throw new Error(`Migration ${file} não tem a função up()`)
    }

    await sequelize.transaction(async (transaction) => {
        const db = { query: (sql) => sequelize.query(sql, { transaction }) }
        await migration.up(db)
        await sequelize.query('INSERT INTO migrations (name) VALUES (:file)', { replacements: { file }, transaction })
    })

    return file
}

/** Executa as migrations pendentes, em ordem, e devolve os nomes executados. */
async function migrate() {
    await ensureMigrationsTable()
    const pending = await listPending()

    return pending.reduce(
        async (previous, file) => [...(await previous), await runOne(file)],
        Promise.resolve([])
    )
}

export default { migrate }
