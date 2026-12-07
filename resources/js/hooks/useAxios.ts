import { useCallback, useEffect, useState } from 'react'
import type { DependencyList, Dispatch, SetStateAction } from 'react'
import { getErrorMessage, isCanceled } from '../utils/getErrorMessage'

export interface UseAxiosResult<T> {
    data: T | null
    error: string | null
    isLoading: boolean
    reload: () => void
    setData: Dispatch<SetStateAction<T | null>>
}

/**
 * Hook genérico de leitura: roda a requisição quando as dependências mudam e entrega os 3 estados
 * (carregando, erro, sucesso). A limpeza do efeito cancela a requisição (AbortController)
 * se o componente sair da tela ou as dependências mudarem antes da resposta.
 */
export function useAxios<T>(request: (signal: AbortSignal) => Promise<T>, dependencies: DependencyList = []): UseAxiosResult<T> {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [reloadCount, setReloadCount] = useState<number>(0)

    useEffect(() => {
        const controller = new AbortController()

        const run = async (): Promise<void> => {
            setIsLoading(true)
            setError(null)

            try {
                setData(await request(controller.signal))
            } catch (requestError: unknown) {
                if (isCanceled(requestError)) {
                    return
                }

                setError(getErrorMessage(requestError))
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false)
                }
            }
        }

        run()

        return () => controller.abort()
    }, [...dependencies, reloadCount])

    const reload = useCallback(() => setReloadCount((count) => count + 1), [])

    return { data, error, isLoading, reload, setData }
}
