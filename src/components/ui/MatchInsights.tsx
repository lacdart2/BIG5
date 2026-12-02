import { Activity, BarChart3 } from 'lucide-react'
import { useLocale } from '../../i18n/LocaleProvider'
import type { MatchDetails } from '../../types/football'

const stats = ['ball_possession', 'shots', 'shots_on_goal', 'shots_off_goal', 'corner_kicks', 'fouls', 'offsides', 'saves', 'yellow_cards', 'red_cards', 'free_kicks', 'goal_kicks', 'throw_ins'] as const

export default function MatchInsights({ match }: { match: MatchDetails }) {
    const { t } = useLocale()
    const available = stats.filter((key) => match.homeStatistics?.[key] != null || match.awayStatistics?.[key] != null)
    if (!match.events.length && !available.length) return null
    return <div className="space-y-4">
        {match.events.length > 0 && <section className="rounded-2xl border border-border bg-surface-1 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Activity size={19} className="text-accent-text" aria-hidden="true" />{t('events.title')}</h2>
            <ol className="mt-4 divide-y divide-border">{match.events.map((event, index) => {
                const label = event.kind === 'goal' ? t(event.detail === 'PENALTY' ? 'events.penalty' : event.detail === 'OWN' ? 'events.ownGoal' : 'events.goal') : event.kind === 'substitution' ? t('events.substitution') : t(event.detail === 'RED' ? 'events.red' : event.detail === 'YELLOW_RED' ? 'events.secondYellow' : event.detail === 'YELLOW' ? 'events.yellow' : 'events.booking')
                return <li key={index} className="flex gap-3 py-3 text-sm"><span className="w-10 shrink-0 font-bold tabular-nums text-accent-text" dir="ltr">{event.minute != null ? `${event.minute}${event.injuryTime ? `+${event.injuryTime}` : ''}′` : '—'}</span><div className="min-w-0"><p className="font-semibold">{label}{event.player ? ` · ${event.player}` : ''}</p>{event.secondaryPlayer && <p className="mt-1 text-xs text-text-2">{event.kind === 'goal' ? t('events.assist') : t('events.playerOut')}: {event.secondaryPlayer}</p>}{event.team && <p className="mt-1 text-xs text-text-3" dir="auto">{event.team}</p>}</div></li>
            })}</ol>
        </section>}
        {available.length > 0 && <section className="rounded-2xl border border-border bg-surface-1 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><BarChart3 size={19} className="text-accent-text" aria-hidden="true" />{t('statistics.title')}</h2>
            <div className="mt-4 flex justify-between gap-2 text-xs font-semibold text-text-2"><span>{match.homeTeam.shortName}</span><span>{match.awayTeam.shortName}</span></div>
            <div className="mt-2 divide-y divide-border">{available.map((key) => <div key={key} className="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 py-3 text-sm"><span className="font-bold tabular-nums" dir="ltr">{match.homeStatistics?.[key] ?? '—'}{key === 'ball_possession' && match.homeStatistics?.[key] != null ? '%' : ''}</span><span className="text-center text-xs text-text-2">{t(`statistics.${key}`)}</span><span className="text-end font-bold tabular-nums" dir="ltr">{match.awayStatistics?.[key] ?? '—'}{key === 'ball_possession' && match.awayStatistics?.[key] != null ? '%' : ''}</span></div>)}</div>
        </section>}
    </div>
}
