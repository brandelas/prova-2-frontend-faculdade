/** Endereço (1×N com o usuário). O dono (user_id) vem do token, nunca do formulário. */
export interface Address {
    id: number
    user_id: number
    street: string
    number: string
    city: string
    state: string
    zip_code: string
    created_at: string
    updated_at: string
}

export type AddressCreate = Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>

export type AddressUpdate = Partial<AddressCreate>
