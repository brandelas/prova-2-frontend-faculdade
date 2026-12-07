import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { updateMe } from '../api/meApi'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useForm } from '../hooks/useForm'
import type { FormErrors } from '../hooks/useForm'
import { getErrorMessage } from '../utils/getErrorMessage'
import { MIN_PASSWORD_LENGTH, isBlank, isEmail } from '../utils/validators'
import { Alert } from '../components/Alert'
import { TextField } from '../components/TextField'
import type { UserUpdate } from '../types/User'

type ProfileValues = { name: string; email: string; password: string }

const validateProfile = ({ name, email, password }: ProfileValues): FormErrors<ProfileValues> => ({
    name: isBlank(name) ? 'Informe seu nome' : undefined,
    email: isEmail(email) ? undefined : 'Informe um e-mail válido',
    password: password && password.length < MIN_PASSWORD_LENGTH ? `A nova senha precisa de ao menos ${MIN_PASSWORD_LENGTH} caracteres` : undefined
})

/** V3: o próprio perfil (GET /me e PUT /me; o id vem só do cookie). */
export function ProfileView() {
    const { user, reloadUser } = useCurrentUser()
    const nameRef = useRef<HTMLInputElement>(null)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const { values, errors, handleChange, validateAll, setValues } = useForm<ProfileValues>(
        { name: user.name, email: user.email, password: '' },
        validateProfile
    )

    // Foco no nome assim que a tela abre
    useEffect(() => {
        nameRef.current?.focus()
    }, [])

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()
        setErrorMessage(null)
        setSuccessMessage(null)

        if (!validateAll()) {
            return
        }

        const { name, email, password } = values
        const changes: UserUpdate = { name, email, ...(password ? { password } : {}) }
        setIsSaving(true)

        try {
            const updated = await updateMe(changes)
            setValues({ name: updated.name, email: updated.email, password: '' })
            setSuccessMessage('Perfil atualizado.')
            reloadUser()
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <section className="card">
            <h1>Meu perfil</h1>
            <p className="muted">Conta criada em {new Date(user.created_at).toLocaleDateString('pt-BR')}.</p>

            <form onSubmit={handleSubmit} noValidate>
                <TextField label="Nome" name="name" value={values.name} error={errors.name} inputRef={nameRef} onChange={handleChange} />
                <TextField label="E-mail" name="email" type="email" value={values.email} error={errors.email} onChange={handleChange} />
                <TextField
                    label="Nova senha (deixe em branco para manter)"
                    name="password"
                    type="password"
                    value={values.password}
                    error={errors.password}
                    autoComplete="new-password"
                    onChange={handleChange}
                />

                <Alert kind="error" message={errorMessage} />
                <Alert kind="success" message={successMessage} />

                <div className="actions">
                    <button type="submit" className="button button-primary" disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar'}</button>
                </div>
            </form>
        </section>
    )
}
