import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { useLocale } from '../../i18n/LocaleProvider'
import type { TeamPerson } from '../../services/scheduleApi'

import { positionGroup } from '../../utils/playerPositions'

const groups = ['goalkeepers', 'defenders', 'midfielders', 'forwards', 'other'] as const

export function PlayerAvatar({ number, photo }: { number?: number; photo?: string }) {
    const [failed, setFailed] = useState(false)
    return <span className="relative flex size-9 shrink-0 sm:size-11 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-slate-800 text-white shadow-sm">
        {photo && !failed ? <img src={photo} alt="" className="size-full object-cover" onError={() => setFailed(true)} /> : <UserRound size={23} aria-hidden="true" />}
        {number != null && <span className="absolute bottom-0 right-0 rounded-full bg-indigo-500 px-1 text-[9px] font-bold leading-4">{number}</span>}
    </span>
}

export default function SquadView({ players }: { players: TeamPerson[] }) {
    const { t } = useLocale()
    const [filter, setFilter] = useState<string>('all')
    const [expanded, setExpanded] = useState(false)
    const available = groups.filter((group) => players.some((player) => positionGroup(player.position) === group))
    const filtered = players.filter((player) => filter === 'all' || positionGroup(player.position) === filter)
    const visible = expanded ? filtered : filtered.slice(0, 4)
    return <div className="p-4 sm:p-5">
        <p className="mb-4 text-xs leading-relaxed text-text-2">{t('squad.note')}</p>
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-2" role="group" aria-label={t('squad.filter')}>
            {(['all', ...available] as const).map((group) => <button type="button" key={group} onClick={() => { setFilter(group); setExpanded(false) }} aria-pressed={filter === group} className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors ${filter === group ? 'border-accent bg-accent text-white' : 'border-border bg-surface-1 text-text hover:bg-surface-2'}`}>{t(`squad.${group}`)}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">{visible.map((player) => <article key={player.id} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-surface-2/60 p-2.5 sm:gap-3 sm:p-4"><PlayerAvatar /><div className="min-w-0"><p dir="auto" className="text-sm font-bold leading-snug [overflow-wrap:normal]">{player.name}</p><p className="mt-1 text-[11px] text-text-2">{t(`squad.${positionGroup(player.position)}`)}</p></div></article>)}</div>
        {filtered.length > 4 && <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border text-sm font-semibold text-accent-text hover:bg-surface-2">{expanded ? t('common.showLess') : t('squad.showAll', { count: filtered.length })}</button>}
    </div>
}
