import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { login, register } from '../api/authApi'
import { useForm } from '../hooks/useForm'
import type { FormErrors } from '../hooks/useForm'
import { getErrorMessage } from '../utils/getErrorMessage'
import { MIN_PASSWORD_LENGTH, isBlank, isEmail } from '../utils/validators'
import { Alert } from './Alert'
import { TextField } from './TextField'

type Mode = 'login' | 'register'

interface AuthValues extends Record<string, string> {
    name: string
    email: string
    password: string
}

const EMPTY_VALUES: AuthValues = { name: '', email: '', password: '' }
const AFTER_LOGIN_PAGE = '/users'

const validateFor = (mode: Mode) => (values: AuthValues): FormErrors<AuthValues> => ({
    name: mode === 'register' && isBlank(values.name) ? 'Informe seu nome' : undefined,
    email: isEmail(values.email) ? undefined : 'Informe um e-mail válido',
    password: values.password.length < MIN_PASSWORD_LENGTH ? `A senha precisa de ao menos ${MIN_PASSWORD_LENGTH} caracteres` : undefined
})

/** V1: login e cadastro na mesma tela. */
export function AuthForm() {
    const [mode, setMode] = useState<Mode>('login')
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const firstFieldRef = useRef<HTMLInputElement>(null)
    const { values, errors, handleChange, validateAll, reset } = useForm<AuthValues>(EMPTY_VALUES, validateFor(mode))

    const isRegister = mode === 'register'

    // Foco no primeiro campo ao abrir e a cada troca entre login e cadastro
    useEffect(() => {
        firstFieldRef.current?.focus()
    }, [mode])

    const submitLogin = async (): Promise<void> => {
        const { user } = await login({ email: values.email, password: values.password })
        setSuccessMessage(`Olá, ${user.name}! Entrando...`)
        window.location.assign(AFTER_LOGIN_PAGE)
    }

    const submitRegister = async (): Promise<void> => {
        const { name, email, password } = values
        const user = await register({ name, email, password })
        setMode('login')
        reset({ ...EMPTY_VALUES, email: user.email })
        setSuccessMessage('Conta criada! Agora entre com seu e-mail e senha.')
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()
        setErrorMessage(null)
        setSuccessMessage(null)

        if (!validateAll()) {
            return
        }

        setIsLoading(true)

        try {
            await (isRegister ? submitRegister() : submitLogin())
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
        } finally {
            setIsLoading(false)
        }
    }

    const handleToggleMode = (): void => {
        setMode(isRegister ? 'login' : 'register')
        setErrorMessage(null)
        setSuccessMessage(null)
        reset({ ...EMPTY_VALUES, email: values.email })
    }

    return (
        <main className="auth-page">
            <section className="card auth-card">
                <p className="brand">Faculdade</p>
                <h1>{isRegister ? 'Criar conta' : 'Entrar'}</h1>
                <p className="muted">{isRegister ? 'Cadastre-se para se matricular nos cursos.' : 'Use seu e-mail e senha.'}</p>

                <form onSubmit={handleSubmit} noValidate>
                    {isRegister && (
                        <TextField label="Nome" name="name" value={values.name} error={errors.name} autoComplete="name" inputRef={firstFieldRef} onChange={handleChange} />
                    )}
                    <TextField
                        label="E-mail"
                        name="email"
                        type="email"
                        value={values.email}
                        error={errors.email}
                        autoComplete="email"
                        inputRef={isRegister ? undefined : firstFieldRef}
                        onChange={handleChange}
                    />
                    <TextField
                        label="Senha"
                        name="password"
                        type="password"
                        value={values.password}
                        error={errors.password}
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        onChange={handleChange}
                    />

                    <Alert kind="error" message={errorMessage} />
                    <Alert kind="success" message={successMessage} />

                    <button type="submit" className="button button-primary" disabled={isLoading}>
                        {isLoading ? 'Aguarde...' : isRegister ? 'Criar conta' : 'Entrar'}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegister ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
                    <button type="button" className="link-button" onClick={handleToggleMode}>
                        {isRegister ? 'Entrar' : 'Criar conta'}
                    </button>
                </p>
            </section>
        </main>
    )
}
