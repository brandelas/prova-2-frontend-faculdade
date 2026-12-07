import clientApi from './_clientApi'
import type { Course } from '../types/Course'

/** /me/courses: matrícula N×N do usuário do token. */

export async function listMyCourses(signal?: AbortSignal): Promise<Course[]> {
    const { data } = await clientApi.get<Course[]>('/me/courses', { signal })
    return data
}

/** Associa: envia o array de ids. */
export async function attachMyCourses(courseIds: number[]): Promise<Course[]> {
    const { data } = await clientApi.post<Course[]>('/me/courses', { courseIds })
    return data
}

/** Desassocia um curso. */
export async function detachMyCourse(courseId: number): Promise<Course[]> {
    const { data } = await clientApi.delete<Course[]>(`/me/courses/${courseId}`)
    return data
}
