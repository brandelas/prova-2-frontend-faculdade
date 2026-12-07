import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { courseApi } from '../api/courseApi'
import { attachMyCourses, detachMyCourse, listMyCourses } from '../api/enrollmentApi'
import { useAxios } from '../hooks/useAxios'
import { getErrorMessage } from '../utils/getErrorMessage'
import { diffSelection, toggleCourse } from '../utils/toggleCourse'
import { Alert } from '../components/Alert'
import { Loading } from '../components/Loading'
import type { Course } from '../types/Course'

const ALL_COURSES = { page: 1, limit: 50 }

interface EnrollmentData {
    courses: Course[]
    enrolledIds: number[]
}

/** Busca as duas listas em paralelo (são independentes): todos os cursos e as minhas matrículas. */
async function loadEnrollment(signal: AbortSignal): Promise<EnrollmentData> {
    const [allCourses, myCourses] = await Promise.all([courseApi.list(ALL_COURSES, signal), listMyCourses(signal)])
    return { courses: allCourses.data, enrolledIds: myCourses.map(({ id }) => id) }
}

/** V7: matrícula (N×N) com caixas de seleção. */
export function EnrollmentView() {
    const { data, error: loadError, isLoading, reload } = useAxios(loadEnrollment, [])
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    // Quando as matrículas chegam (ou recarregam), as caixas refletem o que está salvo
    useEffect(() => {
        setSelectedIds(data?.enrolledIds ?? [])
    }, [data])

    const { toAttach, toDetach } = diffSelection(data?.enrolledIds ?? [], selectedIds)
    const hasChanges = toAttach.length > 0 || toDetach.length > 0

    const handleToggle = (event: ChangeEvent<HTMLInputElement>): void => {
        setSelectedIds((current) => toggleCourse(current, Number(event.target.value)))
        setSuccessMessage(null)
    }

    const handleSave = async (): Promise<void> => {
        setIsSaving(true)
        setErrorMessage(null)
        setSuccessMessage(null)

        try {
            await Promise.all([
                ...(toAttach.length > 0 ? [attachMyCourses(toAttach)] : []),
                ...toDetach.map((courseId) => detachMyCourse(courseId))
            ])
            setSuccessMessage(`Matrícula salva: ${toAttach.length} curso(s) adicionado(s), ${toDetach.length} removido(s).`)
            reload()
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
        } finally {
            setIsSaving(false)
        }
    }

    const handleReset = (): void => setSelectedIds(data?.enrolledIds ?? [])

    return (
        <section className="card">
            <h1>Minha matrícula</h1>
            <p className="muted">Marque os cursos que você faz. Só quem está matriculado entra no chat do curso.</p>

            {isLoading && <Loading />}
            <Alert kind="error" message={loadError} />

            <ul className="list">
                {(data?.courses ?? []).map(({ id, name, workload_hours }) => (
                    <li key={id} className="list-item">
                        <label>
                            <input type="checkbox" value={id} checked={selectedIds.includes(id)} onChange={handleToggle} disabled={isSaving} />{' '}
                            {name}
                        </label>
                        <span className="muted">{workload_hours} h</span>
                    </li>
                ))}
            </ul>

            <Alert kind="error" message={errorMessage} />
            <Alert kind="success" message={successMessage} />

            <div className="actions">
                <button type="button" className="button button-primary" onClick={handleSave} disabled={isSaving || !hasChanges}>{isSaving ? 'Salvando...' : 'Salvar matrícula'}</button>
                <button type="button" className="button" onClick={handleReset} disabled={isSaving || !hasChanges}>Desfazer</button>
            </div>
        </section>
    )
}
