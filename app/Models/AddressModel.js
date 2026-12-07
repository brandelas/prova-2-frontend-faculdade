import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const AddressModel = sequelize.define(
    'Address',
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        user_id: { type: DataTypes.INTEGER, allowNull: false },
        street: { type: DataTypes.STRING(255), allowNull: false },
        number: { type: DataTypes.STRING(20), allowNull: false },
        city: { type: DataTypes.STRING(120), allowNull: false },
        state: { type: DataTypes.CHAR(2), allowNull: false },
        zip_code: { type: DataTypes.STRING(9), allowNull: false }
    },
    {
        tableName: 'addresses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default AddressModel
