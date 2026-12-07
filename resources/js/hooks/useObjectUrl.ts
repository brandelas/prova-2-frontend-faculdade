import { useEffect, useState } from 'react'

/**
 * Transforma um Blob/File em URL temporária (URL.createObjectURL) para <img src>.
 * A limpeza do efeito libera a URL anterior (URL.revokeObjectURL): sem vazamento de memória.
 */
export function useObjectUrl(source: Blob | null): string | null {
    const [url, setUrl] = useState<string | null>(null)

    useEffect(() => {
        if (!source) {
            setUrl(null)
            return
        }

        const objectUrl = URL.createObjectURL(source)
        setUrl(objectUrl)

        return () => URL.revokeObjectURL(objectUrl)
    }, [source])

    return url
}
