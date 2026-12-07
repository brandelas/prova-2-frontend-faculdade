import { useState } from 'react'
import { courseApi } from '../api/courseApi'
import { useAxios } from '../hooks/useAxios'
import { getErrorMessage } from '../utils/getErrorMessage'
import { Alert } from '../components/Alert'
import { CacheBadge } from '../components/CacheBadge'
import { CourseForm } from '../components/CourseForm'
import type { CourseFormValues } from '../components/CourseForm'
import { Loading } from '../components/Loading'
import { Pagination } from '../components/Pagination'
import { RowActions } from '../components/RowActions'
import { Table } from '../components/Table'
import type { Column } from '../components/Table'
import type { Course, CourseCreate } from '../types/Course'

const PAGE_SIZE = 5

const toFormValues = ({ name, description, workload_hours }: Course): CourseFormValues => ({
    name,
    description: description ?? '',
    workload_hours: String(workload_hours)
})

/** V6: CRUD completo de cursos (a terceira entidade), reaproveitando Table, Pagination e useAxios. */
export function CoursesView() {
    const [page, setPage] = useState<number>(1)
    const [editing, setEditing] = useState<Course | null>(null)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const { data, error: loadError, isLoading, reload } = useAxios((signal) => courseApi.list({ page, limit: PAGE_SIZE }, signal), [page])

    const runWrite = async (write: () => Promise<void>, message: string): Promise<boolean> => {
        setIsSaving(true)
        setErrorMessage(null)
        setSuccessMessage(null)

        try {
            await write()
            setSuccessMessage(message)
            reload()
            return true
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
            return false
        } finally {
            setIsSaving(false)
        }
    }

    const handleCreate = (course: CourseCreate): Promise<boolean> => runWrite(async () => {
        await courseApi.create(course)
    }, 'Curso criado.')

    const handleUpdate = (course: CourseCreate): Promise<boolean> => runWrite(async () => {
        await courseApi.update(editing?.id ?? 0, course)
        setEditing(null)
    }, 'Curso atualizado.')

    const handleEdit = (course: Course): void => {
        setEditing(course)
        setSuccessMessage(null)
    }

    const handleCancelEdit = (): void => setEditing(null)

    const handleDelete = async (course: Course): Promise<void> => {
        const isConfirmed = window.confirm(`Excluir o curso "${course.name}"? As matrículas e mensagens dele também somem.`)

        if (!isConfirmed) {
            return
        }

        await runWrite(() => courseApi.remove(course.id), 'Curso excluído.')
    }

    const handlePrevious = (): void => setPage((current) => Math.max(1, current - 1))
    const handleNext = (): void => setPage((current) => data?.next ?? current)

    const columns: Column<Course>[] = [
        { header: 'Curso', render: ({ name, description }) => <><strong>{name}</strong><br /><span className="muted">{description ?? '—'}</span></> },
        { header: 'Carga', render: ({ workload_hours }) => `${workload_hours} h` },
        { header: 'Ações', render: (course) => <RowActions row={course} isBusy={isSaving} onEdit={handleEdit} onDelete={handleDelete} /> }
    ]

    return (
        <>
            <section className="card">
                <div className="page-title">
                    <h1>Cursos</h1>
                    <CacheBadge status={data?.cache ?? null} />
                </div>
                {isLoading && <Loading />}
                <Alert kind="error" message={loadError} />
                {!isLoading && data && <Table rows={data.data} columns={columns} getKey={({ id }) => id} emptyMessage="Nenhum curso cadastrado." />}
                <Pagination
                    page={page}
                    total={data?.total ?? 0}
                    isNextAvailable={data?.next !== null && data?.next !== undefined}
                    isLoading={isLoading}
                    onPrevious={handlePrevious}
                    onNext={handleNext}
                />
            </section>

            <section className="card">
                <h2>{editing ? `Editar "${editing.name}"` : 'Novo curso'}</h2>
                <Alert kind="error" message={errorMessage} />
                <Alert kind="success" message={successMessage} />
                {editing && (
                    <CourseForm key={editing.id} initialValues={toFormValues(editing)} isSaving={isSaving} submitLabel="Salvar" onSubmit={handleUpdate} onCancel={handleCancelEdit} />
                )}
                {!editing && <CourseForm key="new" isSaving={isSaving} submitLabel="Criar curso" onSubmit={handleCreate} />}
            </section>
        </>
    )
}
