import type { Address } from '../types/Address'

interface AddressItemProps {
    address: Address
    isBusy: boolean
    onEdit: (address: Address) => void
    onDelete: (address: Address) => void
}

/** Uma linha da lista de endereços, com os botões de editar e excluir. */
export function AddressItem({ address, isBusy, onEdit, onDelete }: AddressItemProps) {
    const { street, number, city, state, zip_code } = address

    const handleEditClick = (): void => onEdit(address)
    const handleDeleteClick = (): void => onDelete(address)

    return (
        <li className="list-item">
            <span>{`${street}, ${number} · ${city}/${state} · CEP ${zip_code}`}</span>
            <span className="actions">
                <button type="button" className="button button-small" onClick={handleEditClick} disabled={isBusy}>Editar</button>
                <button type="button" className="button button-small button-danger" onClick={handleDeleteClick} disabled={isBusy}>Excluir</button>
            </span>
        </li>
    )
}
