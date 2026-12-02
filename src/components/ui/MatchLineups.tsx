import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLocale } from '../../i18n/LocaleProvider'
import type { MatchLineup, MatchLineupPlayer, Team } from '../../types/football'
import TeamCrest from './TeamCrest'
import { PlayerAvatar } from './SquadView'
import { positionGroup } from '../../utils/playerPositions'

function Pitch({ players }: { players: MatchLineupPlayer[] }) {
    const { t } = useLocale()
    const rows = (['forwards', 'midfielders', 'defenders', 'goalkeepers'] as const).map((role) => ({ role, players: players.filter((player) => positionGroup(player.position) === role) })).filter((row) => row.players.length)
    const unknown = players.filter((player) => positionGroup(player.position) === 'other')
    return <><div className="relative overflow-hidden rounded-2xl border border-emerald-300/25 bg-[#123d32] p-3 sm:p-5" dir="ltr">
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-sm border border-white/25"><div className="absolute inset-x-0 top-1/2 border-t border-white/25" /><div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25" /><div className="absolute left-1/2 top-0 h-10 w-28 -translate-x-1/2 border-x border-b border-white/25" /><div className="absolute bottom-0 left-1/2 h-10 w-28 -translate-x-1/2 border-x border-t border-white/25" /></div>
        <div className="relative flex min-h-[370px] flex-col justify-around gap-5 py-3">{rows.map((row) => <div key={row.role} className="flex flex-wrap justify-center gap-x-2 gap-y-3 sm:gap-x-5">{row.players.map((player) => <div key={player.id} className="flex w-14 min-w-0 flex-col items-center gap-1 text-center sm:w-16"><PlayerAvatar number={player.shirtNumber} photo={player.photo} /><span className="w-full break-words rounded bg-black/50 px-1 py-0.5 text-[10px] font-semibold leading-tight text-white">{player.name}</span></div>)}</div>)}</div>
    </div><p className="mt-2 text-xs leading-relaxed text-text-3">{t('lineup.approximate')}</p>{unknown.length > 0 && <div className="mt-3 text-sm text-text-2"><p className="font-semibold">{t('squad.other')}</p><p>{unknown.map((p) => p.name).join(' · ')}</p></div>}</>
}

export default function MatchLineups({ home, away, homeLineup, awayLineup }: { home: Team; away: Team; homeLineup?: MatchLineup; awayLineup?: MatchLineup }) {
    const { t } = useLocale()
    const [side, setSide] = useState<'home' | 'away'>(homeLineup?.players.length ? 'home' : 'away')
    const lineup = side === 'home' ? homeLineup : awayLineup
    const selectedTeam = side === 'home' ? home : away
    return <section className="rounded-2xl border border-border bg-surface-1 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent-text">{t('lineup.matchday')}</p><h2 className="mt-1 font-display text-xl font-bold">{t('matchDetails.lineups')}</h2></div>{lineup?.formation && <span className="rounded-full bg-accent/10 px-3 py-1 text-sm font-bold text-accent-text" dir="ltr">{lineup.formation}</span>}</div>
        <div className="my-4 grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-1" role="group" aria-label={t('lineup.selectTeam')}>{([['home', home], ['away', away]] as const).map(([key, team]) => <button key={key} type="button" aria-pressed={side === key} onClick={() => setSide(key)} className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-lg px-2 text-xs font-bold ${side === key ? 'bg-surface-1 text-text shadow-sm' : 'text-text-2'}`}><TeamCrest team={team} size={24} /><span className="truncate">{team.shortName}</span></button>)}</div>
        {lineup?.players.length ? <Pitch players={lineup.players} /> : <div className="rounded-xl bg-surface-2 p-4 text-sm text-text-2"><p>{t('lineup.unavailableNote')}</p><Link className="mt-3 inline-flex min-h-10 items-center font-semibold text-accent-text" to={`/team/${selectedTeam.id}`}>{t('lineup.viewSquad')} →</Link></div>}
        {!!lineup?.bench.length && <div className="mt-5"><h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-text-2">{t('matchDetails.bench')}</h3><div className="grid gap-2 sm:grid-cols-2">{lineup.bench.map((player) => <div key={player.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/60 p-2"><PlayerAvatar number={player.shirtNumber} photo={player.photo} /><div className="min-w-0"><p dir="auto" className="text-sm font-semibold">{player.name}</p>{player.position && <p className="text-xs text-text-2">{t(`squad.${positionGroup(player.position)}`)}</p>}</div></div>)}</div></div>}
    </section>
}
