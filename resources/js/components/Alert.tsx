export type AlertKind = 'error' | 'success' | 'info'

interface AlertProps {
    kind: AlertKind
    message: string | null
}

/** Caixa de mensagem dos estados de erro e sucesso. Sem mensagem, não desenha nada. */
export function Alert({ kind, message }: AlertProps) {
    if (!message) {
        return null
    }

    return <p className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{message}</p>
}
