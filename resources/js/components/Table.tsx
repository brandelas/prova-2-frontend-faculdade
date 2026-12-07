import type { ReactNode } from 'react'

export interface Column<T> {
    header: string
    render: (row: T) => ReactNode
}

interface TableProps<T> {
    rows: T[]
    columns: Column<T>[]
    getKey: (row: T) => number
    emptyMessage: string
}

/** Tabela genérica: as colunas sabem desenhar uma linha do tipo T. */
export function Table<T>({ rows, columns, getKey, emptyMessage }: TableProps<T>) {
    if (rows.length === 0) {
        return <p className="muted">{emptyMessage}</p>
    }

    return (
        <table className="table">
            <thead>
                <tr>{columns.map(({ header }) => <th key={header}>{header}</th>)}</tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={getKey(row)}>
                        {columns.map(({ header, render }) => <td key={header}>{render(row)}</td>)}
                    </tr>
                ))}
            </tbody>
        </table>
    )
}
