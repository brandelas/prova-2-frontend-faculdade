// Mensagens do chat: a sala é um curso. Quem grava é o SaveMessageJob (fila save-message), nunca o websocket.
export async function up(db) {
    await db.query(`
        CREATE TABLE messages (
            id SERIAL PRIMARY KEY,
            course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            content TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `)
    await db.query('CREATE INDEX messages_course_id_index ON messages (course_id, created_at)')
}

export async function down(db) {
    await db.query('DROP TABLE messages')
}
