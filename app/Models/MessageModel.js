import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/** Mensagem do chat: a sala é um curso. Gravada só pelo SaveMessageJob. */
const MessageModel = sequelize.define(
    'Message',
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        course_id: { type: DataTypes.INTEGER, allowNull: false },
        user_id: { type: DataTypes.INTEGER, allowNull: false },
        content: { type: DataTypes.TEXT, allowNull: false }
    },
    {
        tableName: 'messages',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    }
)

export default MessageModel
