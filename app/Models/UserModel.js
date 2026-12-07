import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/**
 * Usuário. A senha (hash bcrypt) fica fora de TODA consulta por padrão (defaultScope);
 * só o login pede o escopo "withPassword". O toJSON também remove o campo, por garantia.
 */
const UserModel = sequelize.define(
    'User',
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: DataTypes.STRING(255), allowNull: false },
        email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
        password: { type: DataTypes.TEXT, allowNull: false },
        picture: { type: DataTypes.TEXT, allowNull: true }
    },
    {
        tableName: 'users',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: { attributes: { exclude: ['password'] } },
        scopes: { withPassword: { attributes: { include: ['password'] } } }
    }
)

UserModel.prototype.toJSON = function toJSON() {
    const { password, ...user } = this.get({ plain: true })
    return user
}

export default UserModel
