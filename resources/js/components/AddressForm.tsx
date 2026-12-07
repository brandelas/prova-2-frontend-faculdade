import type { FormEvent } from 'react'
import { useForm } from '../hooks/useForm'
import type { FormErrors } from '../hooks/useForm'
import { isBlank } from '../utils/validators'
import { TextField } from './TextField'
import type { AddressCreate } from '../types/Address'

const EMPTY_ADDRESS: AddressCreate = { street: '', number: '', city: '', state: '', zip_code: '' }

const validateAddress = (values: AddressCreate): FormErrors<AddressCreate> => ({
    street: isBlank(values.street) ? 'Informe a rua' : undefined,
    number: isBlank(values.number) ? 'Informe o número' : undefined,
    city: isBlank(values.city) ? 'Informe a cidade' : undefined,
    state: /^[A-Za-z]{2}$/.test(values.state) ? undefined : 'UF com 2 letras',
    zip_code: /^\d{5}-?\d{3}$/.test(values.zip_code) ? undefined : 'CEP no formato 00000-000'
})

interface AddressFormProps {
    initialValues?: AddressCreate
    isSaving: boolean
    submitLabel: string
    onSubmit: (values: AddressCreate) => Promise<boolean>
    onCancel?: () => void
}

/** Formulário controlado de endereço (criar e editar). O estado da lista fica no pai (estado levantado). */
export function AddressForm({ initialValues = EMPTY_ADDRESS, isSaving, submitLabel, onSubmit, onCancel }: AddressFormProps) {
    const { values, errors, handleChange, validateAll, reset } = useForm<AddressCreate>(initialValues, validateAddress)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()

        if (!validateAll()) {
            return
        }

        const isSaved = await onSubmit({ ...values, state: values.state.toUpperCase() })

        if (isSaved && !onCancel) {
            reset()
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
                <TextField label="Rua" name="street" value={values.street} error={errors.street} onChange={handleChange} />
                <TextField label="Número" name="number" value={values.number} error={errors.number} onChange={handleChange} />
            </div>
            <div className="form-row">
                <TextField label="Cidade" name="city" value={values.city} error={errors.city} onChange={handleChange} />
                <TextField label="UF" name="state" value={values.state} error={errors.state} onChange={handleChange} />
                <TextField label="CEP" name="zip_code" value={values.zip_code} error={errors.zip_code} onChange={handleChange} />
            </div>
            <div className="actions">
                <button type="submit" className="button button-primary" disabled={isSaving}>{isSaving ? 'Salvando...' : submitLabel}</button>
                {onCancel && <button type="button" className="button" onClick={onCancel}>Cancelar</button>}
            </div>
        </form>
    )
}
