interface PaginationProps {
    page: number
    total: number
    isNextAvailable: boolean
    isLoading: boolean
    onPrevious: () => void
    onNext: () => void
}

/** Botões Anterior/Próxima: "Próxima" depende do campo next da API. */
export function Pagination({ page, total, isNextAvailable, isLoading, onPrevious, onNext }: PaginationProps) {
    return (
        <div className="pagination">
            <button type="button" className="button" onClick={onPrevious} disabled={isLoading || page <= 1}>Anterior</button>
            <span className="muted">Página {page} · {total} registros</span>
            <button type="button" className="button" onClick={onNext} disabled={isLoading || !isNextAvailable}>Próxima</button>
        </div>
    )
}
