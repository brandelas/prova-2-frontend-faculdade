import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const CourseModel = sequelize.define(
    'Course',
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: DataTypes.STRING(255), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        workload_hours: { type: DataTypes.INTEGER, allowNull: false }
    },
    {
        tableName: 'courses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default CourseModel
