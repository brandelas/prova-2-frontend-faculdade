import { Sequelize } from 'sequelize'

/**
 * Conexão única com o Postgres. As variáveis vêm do .env (env_file do compose);
 * o host é o alias postgres_host da data-network.
 */
const sequelize = new Sequelize(
    process.env.POSTGRES_DB,
    process.env.POSTGRES_USER,
    process.env.POSTGRES_PASSWORD,
    {
        host: process.env.POSTGRES_HOST ?? 'postgres_host',
        port: Number(process.env.POSTGRES_PORT ?? 5432),
        dialect: 'postgres',
        logging: false
    }
)

export default sequelize
