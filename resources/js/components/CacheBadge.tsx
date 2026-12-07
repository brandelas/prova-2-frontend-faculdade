import type { CacheStatus } from '../types/Paginated'

interface CacheBadgeProps {
    status: CacheStatus | null
}

/** Selo HIT/MISS do cache Redis (lido do header X-Cache). */
export function CacheBadge({ status }: CacheBadgeProps) {
    if (!status) {
        return <span className="badge" title="A resposta não trouxe o header X-Cache">cache —</span>
    }

    return <span className={`badge badge-${status.toLowerCase()}`} title="Header X-Cache da última resposta">cache {status}</span>
}
