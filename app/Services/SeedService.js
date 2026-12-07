import UserService from './UserService.js'
import UserModel from '../Models/UserModel.js'
import CourseModel from '../Models/CourseModel.js'
import AddressModel from '../Models/AddressModel.js'
import UserCourseModel from '../Models/UserCourseModel.js'
import CacheService, { CACHE_NAMESPACES } from './CacheService.js'

/** Usuário de login conhecido (vai no README). A senha é gravada com bcrypt pelo UserService. */
export const TEST_USER = Object.freeze({ name: 'Eloísa Brandão', email: 'teste@faculdade.com', password: '123456' })

const OTHER_USERS = [
    { name: 'Ana Pereira', email: 'ana@faculdade.com', password: '123456' },
    { name: 'Bruno Souza', email: 'bruno@faculdade.com', password: '123456' },
    { name: 'Carla Mendes', email: 'carla@faculdade.com', password: '123456' },
    { name: 'Diego Lima', email: 'diego@faculdade.com', password: '123456' },
    { name: 'Fernanda Rocha', email: 'fernanda@faculdade.com', password: '123456' },
    { name: 'Gabriel Alves', email: 'gabriel@faculdade.com', password: '123456' },
    { name: 'Helena Costa', email: 'helena@faculdade.com', password: '123456' },
    { name: 'Igor Martins', email: 'igor@faculdade.com', password: '123456' },
    { name: 'Juliana Ribeiro', email: 'juliana@faculdade.com', password: '123456' },
    { name: 'Lucas Ferreira', email: 'lucas@faculdade.com', password: '123456' },
    { name: 'Mariana Gomes', email: 'mariana@faculdade.com', password: '123456' }
]

const COURSES = [
    { name: 'Análise e Desenvolvimento de Sistemas', description: 'Desenvolvimento de software do back ao front.', workload_hours: 2000 },
    { name: 'Ciência da Computação', description: 'Fundamentos de computação, algoritmos e teoria.', workload_hours: 3200 },
    { name: 'Engenharia de Software', description: 'Processos, qualidade e arquitetura de software.', workload_hours: 3600 },
    { name: 'Sistemas de Informação', description: 'Tecnologia aplicada aos negócios.', workload_hours: 3000 },
    { name: 'Ciência de Dados', description: 'Estatística, Big Data e aprendizado de máquina.', workload_hours: 2400 }
]

const CITIES = [['Atibaia', 'SP'], ['Bragança Paulista', 'SP'], ['Campinas', 'SP'], ['São Paulo', 'SP']]

const addressFor = (userId, index) => {
    const [city, state] = CITIES[index % CITIES.length]
    return { user_id: userId, street: `Rua das Flores`, number: String(100 + index), city, state, zip_code: `12940-${String(index).padStart(3, '0')}` }
}

/**
 * Popula todas as entidades, inclusive a N×N. Se o usuário de teste já existe, não faz nada
 * (o seed pode ser rodado de novo sem duplicar).
 */
async function seed() {
    const existing = await UserModel.findOne({ where: { email: TEST_USER.email } })

    if (existing) {
        return { isSkipped: true }
    }

    // Em sequência: cada cadastro passa pelo bcrypt do UserService (mesma regra do POST /users)
    const users = await [TEST_USER, ...OTHER_USERS].reduce(
        async (previous, user) => [...(await previous), await UserService.create(user)],
        Promise.resolve([])
    )

    const courses = await CourseModel.bulkCreate(COURSES)
    // bulkCreate não passa pelo CourseService: invalida aqui (os usuários já invalidaram no UserService.create)
    await CacheService.forget(CACHE_NAMESPACES.courses)

    const addresses = users.flatMap((user, index) => [addressFor(user.id, index), ...(index === 0 ? [addressFor(user.id, index + 1)] : [])])
    await AddressModel.bulkCreate(addresses)

    // Matrícula N×N: a usuária de teste nos 3 primeiros cursos; os outros em 2 cursos cada
    const enrollments = users.flatMap((user, index) => {
        const courseIndexes = index === 0 ? [0, 1, 2] : [index % courses.length, (index + 1) % courses.length]
        return courseIndexes.map((courseIndex) => ({ user_id: user.id, course_id: courses[courseIndex].id }))
    })
    await UserCourseModel.bulkCreate(enrollments)

    return { isSkipped: false, users: users.length, courses: courses.length, addresses: addresses.length, enrollments: enrollments.length }
}

export default { seed }
