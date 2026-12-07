// N×N: tabela pivô da matrícula (usuário ↔ curso)
export async function up(db) {
    await db.query(`
        CREATE TABLE user_courses (
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, course_id)
        )
    `)
    await db.query('CREATE INDEX user_courses_course_id_index ON user_courses (course_id)')
}

export async function down(db) {
    await db.query('DROP TABLE user_courses')
}
