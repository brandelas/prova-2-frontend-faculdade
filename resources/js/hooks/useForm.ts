import { useCallback, useState } from 'react'
import type { ChangeEvent } from 'react'

/** Mensagem de erro por campo do formulário. */
export type FormErrors<TValues> = Partial<Record<keyof TValues, string>>

type FieldElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

/**
 * Hook genérico de formulário controlado: guarda os valores, valida ANTES de enviar
 * e devolve os erros de cada campo. TValues é o formato do formulário (ex.: LoginCredentials).
 */
export function useForm<TValues extends Record<string, string>>(initialValues: TValues, validate: (values: TValues) => FormErrors<TValues>) {
    const [values, setValues] = useState<TValues>(initialValues)
    const [errors, setErrors] = useState<FormErrors<TValues>>({})

    const handleChange = useCallback((event: ChangeEvent<FieldElement>) => {
        const { name, value } = event.target
        setValues((previous) => ({ ...previous, [name]: value }))
        setErrors((previous) => ({ ...previous, [name]: undefined }))
    }, [])

    /** Valida tudo e devolve true se pode enviar. */
    const validateAll = (): boolean => {
        const found = validate(values)
        setErrors(found)
        return Object.values(found).every((message) => !message)
    }

    const reset = (nextValues: TValues = initialValues): void => {
        setValues(nextValues)
        setErrors({})
    }

    return { values, errors, handleChange, validateAll, reset, setValues }
}
