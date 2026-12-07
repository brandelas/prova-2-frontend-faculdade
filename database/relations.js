import UserModel from '../app/Models/UserModel.js'
import AddressModel from '../app/Models/AddressModel.js'
import CourseModel from '../app/Models/CourseModel.js'
import UserCourseModel from '../app/Models/UserCourseModel.js'
import MessageModel from '../app/Models/MessageModel.js'

/** Relações entre os Models. Chamado uma vez por cada entrypoint, na subida. */
export default function initRelations() {
    // 1×N: usuário → endereços
    UserModel.hasMany(AddressModel, { foreignKey: 'user_id', as: 'addresses' })
    AddressModel.belongsTo(UserModel, { foreignKey: 'user_id', as: 'user' })

    // N×N: usuário ↔ curso pela pivô user_courses
    UserModel.belongsToMany(CourseModel, { through: UserCourseModel, foreignKey: 'user_id', otherKey: 'course_id', as: 'courses' })
    CourseModel.belongsToMany(UserModel, { through: UserCourseModel, foreignKey: 'course_id', otherKey: 'user_id', as: 'users' })

    // Mensagens do chat: sala (curso) e autor (usuário)
    MessageModel.belongsTo(CourseModel, { foreignKey: 'course_id', as: 'course' })
    MessageModel.belongsTo(UserModel, { foreignKey: 'user_id', as: 'user' })
    CourseModel.hasMany(MessageModel, { foreignKey: 'course_id', as: 'messages' })
}
