import type { FormEvent } from 'react'
import { useForm } from '../hooks/useForm'
import type { FormErrors } from '../hooks/useForm'
import { isBlank } from '../utils/validators'
import { TextField } from './TextField'
import type { CourseCreate } from '../types/Course'

/** No formulário tudo é texto; na hora de enviar vira CourseCreate. */
export type CourseFormValues = { name: string; description: string; workload_hours: string }

export const EMPTY_COURSE: CourseFormValues = { name: '', description: '', workload_hours: '' }

const validateCourse = ({ name, workload_hours }: CourseFormValues): FormErrors<CourseFormValues> => ({
    name: isBlank(name) ? 'Informe o nome do curso' : undefined,
    workload_hours: Number.isInteger(Number(workload_hours)) && Number(workload_hours) > 0 ? undefined : 'Carga horária precisa ser um número inteiro maior que zero'
})

const toCourseCreate = ({ name, description, workload_hours }: CourseFormValues): CourseCreate => ({
    name: name.trim(),
    description: description.trim() || null,
    workload_hours: Number(workload_hours)
})

interface CourseFormProps {
    initialValues?: CourseFormValues
    isSaving: boolean
    submitLabel: string
    onSubmit: (course: CourseCreate) => Promise<boolean>
    onCancel?: () => void
}

export function CourseForm({ initialValues = EMPTY_COURSE, isSaving, submitLabel, onSubmit, onCancel }: CourseFormProps) {
    const { values, errors, handleChange, validateAll, reset } = useForm<CourseFormValues>(initialValues, validateCourse)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()

        if (!validateAll()) {
            return
        }

        const isSaved = await onSubmit(toCourseCreate(values))

        if (isSaved && !onCancel) {
            reset()
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
                <TextField label="Nome" name="name" value={values.name} error={errors.name} onChange={handleChange} />
                <TextField label="Carga horária (h)" name="workload_hours" type="number" value={values.workload_hours} error={errors.workload_hours} onChange={handleChange} />
            </div>
            <TextField label="Descrição (opcional)" name="description" value={values.description} onChange={handleChange} />
            <div className="actions">
                <button type="submit" className="button button-primary" disabled={isSaving}>{isSaving ? 'Salvando...' : submitLabel}</button>
                {onCancel && <button type="button" className="button" onClick={onCancel}>Cancelar</button>}
            </div>
        </form>
    )
}
