import { useState } from 'react'
import { UserRound, Users } from 'lucide-react'
import { useLocale } from '../../i18n/LocaleProvider'
import type { TeamPerson } from '../../services/scheduleApi'

import { positionGroup } from '../../utils/playerPositions'

const groups = ['goalkeepers', 'defenders', 'midfielders', 'forwards', 'other'] as const

export function PlayerAvatar({ number, photo }: { number?: number; photo?: string }) {
    const [failed, setFailed] = useState(false)
    return <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-slate-800 text-white shadow-sm">
        {photo && !failed ? <img src={photo} alt="" className="size-full object-cover" onError={() => setFailed(true)} /> : <UserRound size={23} aria-hidden="true" />}
        {number != null && <span className="absolute bottom-0 right-0 rounded-full bg-indigo-500 px-1 text-[9px] font-bold leading-4">{number}</span>}
    </span>
}

export default function SquadView({ players }: { players: TeamPerson[] }) {
    const { t } = useLocale()
    const [filter, setFilter] = useState<string>('all')
    const available = groups.filter((group) => players.some((player) => positionGroup(player.position) === group))
    const visible = filter === 'all' ? available : available.filter((group) => group === filter)
    return <div className="p-4 sm:p-5">
        <div className="mb-4 flex items-start gap-3 rounded-xl bg-accent/10 p-3 text-sm text-text-2"><Users size={18} className="mt-0.5 shrink-0 text-accent-text" aria-hidden="true" /><p>{t('squad.note')}</p></div>
        <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t('squad.filter')}>
            {(['all', ...available] as const).map((group) => <button type="button" key={group} onClick={() => setFilter(group)} aria-pressed={filter === group} className={`min-h-10 shrink-0 rounded-full px-3 text-xs font-semibold transition-colors ${filter === group ? 'bg-accent text-white' : 'bg-surface-2 text-text-2 hover:text-text'}`}>{t(`squad.${group}`)}</button>)}
        </div>
        <div className="space-y-5">{visible.map((group) => <section key={group}>
            <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-bold uppercase tracking-widest text-text-2">{t(`squad.${group}`)}</h3><span className="text-xs tabular-nums text-text-3">{players.filter((p) => positionGroup(p.position) === group).length}</span></div>
            <div className="grid gap-2 sm:grid-cols-2">{players.filter((p) => positionGroup(p.position) === group).map((player) => <article key={player.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface-2/60 p-3"><PlayerAvatar /><div className="min-w-0"><p dir="auto" className="break-words text-sm font-bold leading-snug">{player.name}</p><p className="mt-1 text-xs text-text-2">{[t(`squad.${positionGroup(player.position)}`), player.nationality].filter(Boolean).join(' · ') || t('team.player')}</p></div></article>)}</div>
        </section>)}</div>
    </div>
}
