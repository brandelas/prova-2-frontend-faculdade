import { StrictMode } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { ProtectedLayout } from '../components/ProtectedLayout'
import '../../css/app.css'

/** Monta uma view protegida (com Header e verificação do token) no #root da página. */
export function mountPage(Page: ComponentType): void {
    const root = document.getElementById('root')

    if (!root) {
        return
    }

    createRoot(root).render(
        <StrictMode>
            <ProtectedLayout><Page /></ProtectedLayout>
        </StrictMode>
    )
}
