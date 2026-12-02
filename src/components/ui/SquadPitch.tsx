import { Grid2X2 } from 'lucide-react'
import { useLocale } from '../../i18n/LocaleProvider'
import type { TeamPerson } from '../../services/scheduleApi'
import { positionGroup } from '../../utils/playerPositions'
import { PlayerAvatar } from './SquadView'

const roles = ['forwards', 'midfielders', 'defenders', 'goalkeepers'] as const

/** A positional overview of the whole squad, not a selected starting eleven. */
export default function SquadPitch({ players }: { players: TeamPerson[] }) {
    const { t } = useLocale()
    const unknown = players.filter((player) => positionGroup(player.position) === 'other')
    return <section className="overflow-hidden rounded-2xl border border-border bg-surface-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-4 sm:px-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Grid2X2 size={19} className="text-accent-text" aria-hidden="true" />{t('squad.pitchTitle')}</h2>
            <span className="text-xs text-text-2">{t('squad.pitchBadge')}</span>
        </div>
        <div className="p-3 sm:p-5">
            <p className="mb-3 text-xs leading-relaxed text-text-2">{t('squad.pitchNote')}</p>
            <div className="relative overflow-hidden rounded-xl border border-emerald-500/30 bg-[#114432] p-3 sm:p-5" dir="ltr">
                <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-sm border border-white/30"><div className="absolute inset-x-0 top-1/2 border-t border-white/30" /><div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" /><div className="absolute left-1/2 top-0 h-10 w-28 -translate-x-1/2 border-x border-b border-white/30" /><div className="absolute bottom-0 left-1/2 h-10 w-28 -translate-x-1/2 border-x border-t border-white/30" /></div>
                <div className="relative space-y-4 py-3">{roles.map((role) => {
                    const group = players.filter((player) => positionGroup(player.position) === role)
                    if (!group.length) return null
                    return <div key={role} role="region" aria-label={t(`squad.${role}`)} className="rounded-lg bg-black/20 px-1 py-2">
                        <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-wider text-white/85" dir="auto">{t(`squad.${role}`)}</p>
                        <div className="flex flex-wrap justify-center gap-x-1 gap-y-3 sm:gap-x-3">{group.map((player) => <div key={player.id} className="flex w-[4.4rem] min-w-0 flex-col items-center gap-1 text-center sm:w-20"><PlayerAvatar /><span className="w-full rounded bg-black/60 px-1 py-0.5 text-[10px] font-semibold leading-tight text-white" dir="auto">{player.name}</span></div>)}</div>
                    </div>
                })}</div>
            </div>
            {unknown.length > 0 && <div className="mt-3 text-xs text-text-2"><span className="font-semibold">{t('squad.other')}: </span><span dir="auto">{unknown.map((player) => player.name).join(' · ')}</span></div>}
        </div>
    </section>
}
