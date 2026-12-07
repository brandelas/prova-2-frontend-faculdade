import { useState } from 'react'
import { listUsers } from '../api/userApi'
import { useAxios } from '../hooks/useAxios'
import { Alert } from '../components/Alert'
import { CacheBadge } from '../components/CacheBadge'
import { Loading } from '../components/Loading'
import { Pagination } from '../components/Pagination'
import { Table } from '../components/Table'
import type { Column } from '../components/Table'
import type { User } from '../types/User'

const PAGE_SIZE = 5

const COLUMNS: Column<User>[] = [
    { header: 'Nome', render: ({ name }) => name },
    { header: 'E-mail', render: ({ email }) => email },
    { header: 'Foto', render: ({ picture }) => (picture ? 'sim' : 'não') }
]

/** V2: diretório de usuários, paginado, com o selo HIT/MISS do cache. */
export function UsersView() {
    const [page, setPage] = useState<number>(1)
    const { data, error, isLoading } = useAxios((signal) => listUsers({ page, limit: PAGE_SIZE }, signal), [page])

    const handlePrevious = (): void => setPage((current) => Math.max(1, current - 1))
    const handleNext = (): void => setPage((current) => data?.next ?? current)

    return (
        <section className="card">
            <div className="page-title">
                <h1>Usuários</h1>
                <CacheBadge status={data?.cache ?? null} />
            </div>

            {isLoading && <Loading />}
            <Alert kind="error" message={error} />
            {!isLoading && data && <Table rows={data.data} columns={COLUMNS} getKey={({ id }) => id} emptyMessage="Nenhum usuário." />}

            <Pagination
                page={page}
                total={data?.total ?? 0}
                isNextAvailable={data?.next !== null && data?.next !== undefined}
                isLoading={isLoading}
                onPrevious={handlePrevious}
                onNext={handleNext}
            />
        </section>
    )
}
