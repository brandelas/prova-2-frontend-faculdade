/** Curso (terceira entidade; N×N com o usuário; é a sala do chat). */
export interface Course {
    id: number
    name: string
    description: string | null
    workload_hours: number
    created_at: string
    updated_at: string
}

export type CourseCreate = Omit<Course, 'id' | 'created_at' | 'updated_at'>

export type CourseUpdate = Partial<CourseCreate>
