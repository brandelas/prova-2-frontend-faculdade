import express, { Router } from 'express'

import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js'
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js'
import UploadPictureMiddleware from '../app/Http/Middlewares/UploadPictureMiddleware.js'
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js'

import MetricsController from '../app/Http/Controllers/Metrics/MetricsController.js'

import LoginController from '../app/Http/Controllers/Auth/LoginController.js'
import CreateUserController from '../app/Http/Controllers/User/CreateUserController.js'
import ListUsersController from '../app/Http/Controllers/User/ListUsersController.js'

import GetMeController from '../app/Http/Controllers/Me/GetMeController.js'
import UpdateMeController from '../app/Http/Controllers/Me/UpdateMeController.js'
import DeleteMeController from '../app/Http/Controllers/Me/DeleteMeController.js'

import UploadMyPictureController from '../app/Http/Controllers/Picture/UploadMyPictureController.js'
import GetMyPictureController from '../app/Http/Controllers/Picture/GetMyPictureController.js'

import ListMyAddressesController from '../app/Http/Controllers/Address/ListMyAddressesController.js'
import GetMyAddressController from '../app/Http/Controllers/Address/GetMyAddressController.js'
import CreateMyAddressController from '../app/Http/Controllers/Address/CreateMyAddressController.js'
import UpdateMyAddressController from '../app/Http/Controllers/Address/UpdateMyAddressController.js'
import DeleteMyAddressController from '../app/Http/Controllers/Address/DeleteMyAddressController.js'

import ListMyCoursesController from '../app/Http/Controllers/Enrollment/ListMyCoursesController.js'
import AttachMyCoursesController from '../app/Http/Controllers/Enrollment/AttachMyCoursesController.js'
import DetachMyCourseController from '../app/Http/Controllers/Enrollment/DetachMyCourseController.js'

import ListCoursesController from '../app/Http/Controllers/Course/ListCoursesController.js'
import GetCourseController from '../app/Http/Controllers/Course/GetCourseController.js'
import CreateCourseController from '../app/Http/Controllers/Course/CreateCourseController.js'
import UpdateCourseController from '../app/Http/Controllers/Course/UpdateCourseController.js'
import DeleteCourseController from '../app/Http/Controllers/Course/DeleteCourseController.js'

import SearchUsersController from '../app/Http/Controllers/Search/SearchUsersController.js'

/**
 * Rotas da API, SEM prefixo: o navegador chama /api/..., e o Nginx remove o /api antes de repassar.
 */
const router = Router()

/** Primeiro de todos: mede toda requisição (method, route, status), inclusive as recusadas */
router.use(MetricsMiddleware)
router.use(ParseCookiesMiddleware)
router.use(express.json())
router.use(express.urlencoded({ extended: true }))

/** Métricas para o Prometheus (data-network). O Nginx bloqueia /api/metrics: o navegador não chega aqui */
router.get('/metrics', MetricsController)

/** Públicas: as ÚNICAS rotas sem o cookie auth_token */
router.post('/login', LoginController)
router.post('/users', CreateUserController)

/** Daqui para baixo, TUDO exige o cookie (um único AuthMiddleware) */
router.use(AuthMiddleware)

/** API Contextual: o usuário vem só do token, nunca da URL nem do corpo */
router.get('/me', GetMeController)
router.put('/me', UpdateMeController)
router.delete('/me', DeleteMeController)

router.post('/me/picture', UploadPictureMiddleware, UploadMyPictureController)
router.get('/me/picture', GetMyPictureController)

router.get('/me/addresses', ListMyAddressesController)
router.get('/me/addresses/:id', GetMyAddressController)
router.post('/me/addresses', CreateMyAddressController)
router.put('/me/addresses/:id', UpdateMyAddressController)
router.delete('/me/addresses/:id', DeleteMyAddressController)

router.get('/me/courses', ListMyCoursesController)
router.post('/me/courses', AttachMyCoursesController)
router.delete('/me/courses/:id', DetachMyCourseController)

/** Diretório de usuários (paginado) */
router.get('/users', ListUsersController)

/** Cursos: CRUD da terceira entidade */
router.get('/courses', ListCoursesController)
router.get('/courses/:id', GetCourseController)
router.post('/courses', CreateCourseController)
router.put('/courses/:id', UpdateCourseController)
router.delete('/courses/:id', DeleteCourseController)

/** Busca no Elasticsearch (protegida pelo mesmo AuthMiddleware) */
router.get('/search/users', SearchUsersController)

router.use((request, response) => response.status(404).json({ error: 'Rota não encontrada' }))

export default router
