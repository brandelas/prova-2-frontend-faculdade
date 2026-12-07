interface LoadingProps {
    label?: string
}

/** Estado de carregamento visível. */
export function Loading({ label = 'Carregando...' }: LoadingProps) {
    return <p className="loading" role="status"><span className="spinner" aria-hidden="true" />{label}</p>
}
