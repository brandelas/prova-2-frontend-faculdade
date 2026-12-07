interface RowActionsProps<T> {
    row: T
    isBusy: boolean
    onEdit: (row: T) => void
    onDelete: (row: T) => void
}

/** Botões Editar/Excluir de uma linha de tabela, genéricos para qualquer entidade. */
export function RowActions<T>({ row, isBusy, onEdit, onDelete }: RowActionsProps<T>) {
    const handleEditClick = (): void => onEdit(row)
    const handleDeleteClick = (): void => onDelete(row)

    return (
        <span className="actions">
            <button type="button" className="button button-small" onClick={handleEditClick} disabled={isBusy}>Editar</button>
            <button type="button" className="button button-small button-danger" onClick={handleDeleteClick} disabled={isBusy}>Excluir</button>
        </span>
    )
}
