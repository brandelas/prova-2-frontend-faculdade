import { useEffect, useState } from 'react'

/**
 * Devolve o valor só depois de "delay" ms sem mudanças (debounce).
 * A limpeza do efeito cancela o timer anterior a cada tecla.
 */
export function useDebounce<T>(value: T, delay = 300): T {
    const [debounced, setDebounced] = useState<T>(value)

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delay)
        return () => window.clearTimeout(timer)
    }, [value, delay])

    return debounced
}
