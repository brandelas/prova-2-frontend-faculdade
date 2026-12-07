import type { ChangeEvent, Ref } from 'react'

interface TextFieldProps {
    label: string
    name: string
    value: string
    error?: string
    type?: 'text' | 'email' | 'password' | 'number'
    autoComplete?: string
    inputRef?: Ref<HTMLInputElement>
    onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

/** Campo controlado com rótulo e mensagem de validação. */
export function TextField({ label, name, value, error, type = 'text', autoComplete, inputRef, onChange }: TextFieldProps) {
    const errorId = `${name}-error`

    return (
        <label className="field">
            <span className="field-label">{label}</span>
            <input
                ref={inputRef}
                name={name}
                type={type}
                value={value}
                autoComplete={autoComplete}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={onChange}
            />
            {error && <span className="field-error" id={errorId}>{error}</span>}
        </label>
    )
}
