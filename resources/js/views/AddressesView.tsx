import { useState } from 'react'
import { createMyAddress, deleteMyAddress, listMyAddresses, updateMyAddress } from '../api/addressApi'
import { useAxios } from '../hooks/useAxios'
import { getErrorMessage } from '../utils/getErrorMessage'
import { Alert } from '../components/Alert'
import { AddressForm } from '../components/AddressForm'
import { AddressItem } from '../components/AddressItem'
import { Loading } from '../components/Loading'
import type { Address, AddressCreate } from '../types/Address'

const toFormValues = ({ street, number, city, state, zip_code }: Address): AddressCreate => ({ street, number, city, state, zip_code })

/** V5: os endereços do próprio usuário (1×N), com criar, editar e excluir. */
export function AddressesView() {
    const { data: addresses, error: loadError, isLoading, setData } = useAxios((signal) => listMyAddresses(signal), [])
    const [editing, setEditing] = useState<Address | null>(null)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    /** Roda uma escrita com os 3 estados; devolve true se deu certo. */
    const runWrite = async (write: () => Promise<void>, message: string): Promise<boolean> => {
        setIsSaving(true)
        setErrorMessage(null)
        setSuccessMessage(null)

        try {
            await write()
            setSuccessMessage(message)
            return true
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
            return false
        } finally {
            setIsSaving(false)
        }
    }

    const handleCreate = (values: AddressCreate): Promise<boolean> => runWrite(async () => {
        const created = await createMyAddress(values)
        setData((current) => [...(current ?? []), created])
    }, 'Endereço adicionado.')

    const handleUpdate = (values: AddressCreate): Promise<boolean> => runWrite(async () => {
        const updated = await updateMyAddress(editing?.id ?? 0, values)
        setData((current) => (current ?? []).map((address) => (address.id === updated.id ? updated : address)))
        setEditing(null)
    }, 'Endereço atualizado.')

    const handleEdit = (address: Address): void => {
        setEditing(address)
        setSuccessMessage(null)
    }

    const handleCancelEdit = (): void => setEditing(null)

    const handleDelete = async (address: Address): Promise<void> => {
        const isConfirmed = window.confirm(`Excluir o endereço ${address.street}, ${address.number}?`)

        if (!isConfirmed) {
            return
        }

        await runWrite(async () => {
            await deleteMyAddress(address.id)
            setData((current) => (current ?? []).filter(({ id }) => id !== address.id))
        }, 'Endereço excluído.')
    }

    return (
        <>
            <section className="card">
                <h1>Meus endereços</h1>
                {isLoading && <Loading />}
                <Alert kind="error" message={loadError} />
                {!isLoading && addresses?.length === 0 && <p className="muted">Você ainda não cadastrou endereços.</p>}
                <ul className="list">
                    {(addresses ?? []).map((address) => (
                        <AddressItem key={address.id} address={address} isBusy={isSaving} onEdit={handleEdit} onDelete={handleDelete} />
                    ))}
                </ul>
            </section>

            <section className="card">
                <h2>{editing ? 'Editar endereço' : 'Novo endereço'}</h2>
                <Alert kind="error" message={errorMessage} />
                <Alert kind="success" message={successMessage} />
                {editing && (
                    <AddressForm key={editing.id} initialValues={toFormValues(editing)} isSaving={isSaving} submitLabel="Salvar" onSubmit={handleUpdate} onCancel={handleCancelEdit} />
                )}
                {!editing && <AddressForm key="new" isSaving={isSaving} submitLabel="Adicionar" onSubmit={handleCreate} />}
            </section>
        </>
    )
}
