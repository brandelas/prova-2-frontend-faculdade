// 1×N: um usuário tem muitos endereços (addresses.user_id)
export async function up(db) {
    await db.query(`
        CREATE TABLE addresses (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            street VARCHAR(255) NOT NULL,
            number VARCHAR(20) NOT NULL,
            city VARCHAR(120) NOT NULL,
            state CHAR(2) NOT NULL,
            zip_code VARCHAR(9) NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `)
    await db.query('CREATE INDEX addresses_user_id_index ON addresses (user_id)')
}

export async function down(db) {
    await db.query('DROP TABLE addresses')
}
