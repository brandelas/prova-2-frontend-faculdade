import { clearAuthCookie } from '../utils/authCookie'
import { LOGIN_PAGE } from '../api/_clientApi'
import { useCurrentUser } from '../hooks/useCurrentUser'

interface NavItem {
    href: string
    label: string
}

export const NAV_ITEMS: readonly NavItem[] = [
    { href: '/users', label: 'Usuários' },
    { href: '/profile', label: 'Meu perfil' },
    { href: '/picture', label: 'Minha foto' },
    { href: '/addresses', label: 'Endereços' },
    { href: '/courses', label: 'Cursos' },
    { href: '/enrollment', label: 'Matrícula' },
    { href: '/search', label: 'Busca' },
    { href: '/chat', label: 'Chat' }
]

/** Menu comum a todas as telas logadas, com o botão de sair. */
export function Header() {
    const { user } = useCurrentUser()
    const currentPath = window.location.pathname.replace(/\.html$/, '')

    const handleLogout = (): void => {
        clearAuthCookie()
        window.location.assign(LOGIN_PAGE)
    }

    return (
        <header className="app-header">
            <p className="brand">Faculdade</p>
            <nav className="app-nav" aria-label="Principal">
                {NAV_ITEMS.map(({ href, label }) => (
                    <a key={href} href={href} aria-current={currentPath === href ? 'page' : undefined}>{label}</a>
                ))}
            </nav>
            <span className="muted">{user.name}</span>
            <button type="button" className="button button-small" onClick={handleLogout}>Sair</button>
        </header>
    )
}
