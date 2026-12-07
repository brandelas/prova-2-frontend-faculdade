import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/** Model da tabela pivô N×N (matrícula usuário ↔ curso) */
const UserCourseModel = sequelize.define(
    'UserCourse',
    {
        user_id: { type: DataTypes.INTEGER, primaryKey: true },
        course_id: { type: DataTypes.INTEGER, primaryKey: true }
    },
    {
        tableName: 'user_courses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    }
)

export default UserCourseModel
