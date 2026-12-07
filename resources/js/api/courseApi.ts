import { createCrudApi } from './createCrudApi'
import type { Course, CourseCreate, CourseUpdate } from '../types/Course'

/** /courses: CRUD da terceira entidade, gerado pela fábrica genérica. */
export const courseApi = createCrudApi<Course, CourseCreate, CourseUpdate>('courses')
