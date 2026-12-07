import clientApi from './_clientApi'
import type { Address, AddressCreate, AddressUpdate } from '../types/Address'

/** /me/addresses: os endereços do usuário do token (1×N). */

export async function listMyAddresses(signal?: AbortSignal): Promise<Address[]> {
    const { data } = await clientApi.get<Address[]>('/me/addresses', { signal })
    return data
}

export async function createMyAddress(address: AddressCreate): Promise<Address> {
    const { data } = await clientApi.post<Address>('/me/addresses', address)
    return data
}

export async function updateMyAddress(id: number, changes: AddressUpdate): Promise<Address> {
    const { data } = await clientApi.put<Address>(`/me/addresses/${id}`, changes)
    return data
}

export async function deleteMyAddress(id: number): Promise<void> {
    await clientApi.delete(`/me/addresses/${id}`)
}
