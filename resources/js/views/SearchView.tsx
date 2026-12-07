import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { searchUsers } from '../api/searchApi'
import { useAxios } from '../hooks/useAxios'
import { useDebounce } from '../hooks/useDebounce'
import { Alert } from '../components/Alert'
import { Loading } from '../components/Loading'
import { Pagination } from '../components/Pagination'
import type { Paginated } from '../types/Paginated'
import type { UserSearchResult } from '../types/Search'

const PAGE_SIZE = 5
const DEBOUNCE_MS = 300
const EMPTY_PAGE: Paginated<UserSearchResult> = { page: 1, limit: PAGE_SIZE, total: 0, next: null, data: [] }

/** V8: busca de usuários no Elasticsearch, disparada ~300 ms depois da última tecla. */
export function SearchView() {
    const inputRef = useRef<HTMLInputElement>(null)
    const [text, setText] = useState<string>('')
    const [page, setPage] = useState<number>(1)
    const debouncedText = useDebounce(text.trim(), DEBOUNCE_MS)
    const isTyping = text.trim() !== debouncedText
    const isQueryFilled = debouncedText.length > 0

    const { data, error, isLoading } = useAxios(
        (signal) => (isQueryFilled ? searchUsers(debouncedText, { page, limit: PAGE_SIZE }, signal) : Promise.resolve(EMPTY_PAGE)),
        [debouncedText, page]
    )

    useEffect(() => {
        inputRef.current?.focus()
    }, [])

    const handleTextChange = (event: ChangeEvent<HTMLInputElement>): void => {
        setText(event.target.value)
        setPage(1)
    }

    const handlePrevious = (): void => setPage((current) => Math.max(1, current - 1))
    const handleNext = (): void => setPage((current) => data?.next ?? current)

    return (
        <section className="card">
            <h1>Buscar usuários</h1>
            <p className="muted">Busca por nome ou e-mail no Elasticsearch, tolerante a erro de digitação (ex.: "elisa", "brandao").</p>

            <label className="field">
                <span className="field-label">Termo</span>
                <input ref={inputRef} type="search" value={text} onChange={handleTextChange} placeholder="Digite um nome ou e-mail" />
            </label>

            {(isTyping || (isQueryFilled && isLoading)) && <Loading label="Buscando..." />}
            <Alert kind="error" message={error} />

            {!isTyping && !isLoading && isQueryFilled && data && (
                <>
                    <p className="muted">{data.total} resultado(s) para "{debouncedText}"</p>
                    <ul className="list">
                        {data.data.map(({ id, name, email, score }) => (
                            <li key={id} className="list-item">
                                <span><strong>{name}</strong><br /><span className="muted">{email}</span></span>
                                <span className="badge" title="Relevância calculada pelo Elasticsearch">{score.toFixed(2)}</span>
                            </li>
                        ))}
                    </ul>
                    <Pagination page={page} total={data.total} isNextAvailable={data.next !== null} isLoading={isLoading} onPrevious={handlePrevious} onNext={handleNext} />
                </>
            )}
        </section>
    )
}
