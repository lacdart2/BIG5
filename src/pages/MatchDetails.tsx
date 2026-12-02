import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Trophy, UserRound } from 'lucide-react'
import LeagueEmblem from '../components/ui/LeagueEmblem'
import ScheduleLoading from '../components/ui/ScheduleLoading'
import TeamCrest from '../components/ui/TeamCrest'
import LiveIndicator from '../components/ui/LiveIndicator'
import BroadcastInfo from '../components/ui/BroadcastInfo'
import { fetchMatchDetails, fetchTeamProfile, scheduleErrorMessage } from '../services/scheduleApi'
import { useLocale } from '../i18n/LocaleProvider'
import type { MatchDetails, MatchLineup } from '../types/football'

function MatchDetailsPage() {
    const { matchId } = useParams()
    const [match, setMatch] = useState<MatchDetails | null>(null)
    const [homeVenue, setHomeVenue] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const { t, competitionName, dateLocale, isRTL } = useLocale()

    useEffect(() => {
        if (!matchId) return
        let active = true
        setIsLoading(true)
        setError(null)
        setHomeVenue(null)

        fetchMatchDetails(matchId)
            .then((result) => {
                if (!active) return
                setMatch(result)
                if (!result.venue) {
                    fetchTeamProfile(result.homeTeam.id)
                        .then((team) => { if (active) setHomeVenue(team.venue ?? null) })
                        .catch(() => { /* Optional fallback; match details remain usable. */ })
                }
            })
            .catch((error) => {
                if (active) setError(scheduleErrorMessage(error, t('matchDetails.error')))
            })
            .finally(() => { if (active) setIsLoading(false) })

        return () => { active = false }
    }, [matchId, t])

    if (isLoading) {
        return (
            <div className="mx-auto w-full max-w-2xl p-4">
                <div className="rounded-2xl border border-border bg-surface-1 p-6">
                    <ScheduleLoading>{t('matchDetails.loading')}</ScheduleLoading>
                </div>
            </div>
        )
    }

    if (error || !match) {
        return (
            <div className="mx-auto w-full max-w-2xl p-4">
                <Link to="/" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-accent-text">
                    <ArrowLeft size={16} className={isRTL ? '-scale-x-100' : ''} />
                    {t('matchDetails.back')}
                </Link>
                <div className="rounded-2xl border border-border bg-surface-1 p-6">
                    <p className="text-sm text-text-2">{error ?? t('matchDetails.error')}</p>
                </div>
            </div>
        )
    }

    const kickoff = new Date(match.kickoff)
    const dateLabel = kickoff.toLocaleDateString(dateLocale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    })
    const timeLabel = kickoff.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const statusLabel = match.status === 'live'
        ? t('common.live')
        : match.status === 'finished'
            ? t('matchDetails.finished')
            : t('common.upcoming')

    return (
        <div className="mx-auto w-full max-w-2xl space-y-4 p-4 pb-24 lg:pb-8">
            <div className="flex items-center justify-between gap-3">
                <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-accent-text hover:text-text">
                    <ArrowLeft size={18} className={isRTL ? '-scale-x-100' : ''} />
                    {t('matchDetails.back')}
                </Link>

            </div>

            <section className="overflow-hidden rounded-3xl border border-accent/25 bg-surface-1">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-accent/5 px-5 py-4">
                    <div className="flex min-w-0 items-center gap-2">
                        <LeagueEmblem src={match.competitionEmblem} label={match.competition} />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{competitionName(match.competition)}</p>
                            {match.matchday != null && (
                                <p className="text-xs text-text-2">{t('featured.matchday', { count: match.matchday })}</p>
                            )}
                        </div>
                    </div>
                    {match.status === 'live'
                        ? <LiveIndicator minute={match.minute} />
                        : <span className="rounded-full bg-surface-3 px-3 py-1 text-xs font-semibold text-text-2">{statusLabel}</span>}
                </div>

                <div className="today-hero px-5 py-8">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                        <Link
                            to={'/team/' + match.homeTeam.id}
                            className="flex min-w-0 flex-col items-center gap-3 rounded-2xl p-2 text-center transition-colors hover:bg-surface-1/50 active:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent-text"
                        >
                            <TeamCrest team={match.homeTeam} size={64} />
                            <h1 dir="ltr" className="break-words font-display text-base font-extrabold">{match.homeTeam.name}</h1>
                            <span className="text-[11px] font-semibold text-accent-text">{t('matchDetails.viewTeam')}</span>
                        </Link>

                        <div className="text-center" dir="ltr">
                            {match.status === 'upcoming' ? (
                                <>
                                    <p className="font-display text-4xl font-extrabold">{timeLabel}</p>
                                    <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-text-2">{t('featured.kickoff')}</p>
                                </>
                            ) : (
                                <>
                                    <p className="flex items-center gap-2 font-display text-5xl font-extrabold tracking-tight">
                                        <span>{match.homeScore ?? '—'}</span>
                                        <span className="text-text-2">:</span>
                                        <span>{match.awayScore ?? '—'}</span>
                                    </p>
                                    <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-text-2">{statusLabel}</p>
                                </>
                            )}
                        </div>

                        <Link
                            to={'/team/' + match.awayTeam.id}
                            className="flex min-w-0 flex-col items-center gap-3 rounded-2xl p-2 text-center transition-colors hover:bg-surface-1/50 active:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent-text"
                        >
                            <TeamCrest team={match.awayTeam} size={64} />
                            <h1 dir="ltr" className="break-words font-display text-base font-extrabold">{match.awayTeam.name}</h1>
                            <span className="text-[11px] font-semibold text-accent-text">{t('matchDetails.viewTeam')}</span>
                        </Link>
                    </div>

                    <p className="mt-7 text-center text-sm text-text-2">{dateLabel}</p>
                </div>
            </section>

            {(match.homeLineup || match.awayLineup) && (
                <section className="rounded-2xl border border-border bg-surface-1 p-5">
                    <h2 className="font-display text-lg font-bold">{t('matchDetails.lineups')}</h2>
                    <div className="mt-4 grid gap-6 sm:grid-cols-2">
                        {([ [match.homeTeam.name, match.homeLineup], [match.awayTeam.name, match.awayLineup] ] as [string, MatchLineup | undefined][]).map(([name, lineup]) => (
                            <div key={name}>
                                <h3 className="font-bold" dir="auto">{name}</h3>
                                {lineup?.formation && <p className="mt-1 text-sm text-text-2">{t('matchDetails.formation')}: <span dir="ltr">{lineup.formation}</span></p>}
                                {lineup?.players.length ? <><h4 className="mt-3 text-xs font-semibold text-text-2">{t('matchDetails.starting')}</h4><ul className="mt-2 space-y-1 text-sm">{lineup.players.map((player) => <li key={player.id} dir="auto">{player.shirtNumber != null ? `${player.shirtNumber}. ` : ''}{player.name}</li>)}</ul></> : <p className="mt-3 text-sm text-text-2">{t('matchDetails.lineupUnavailable')}</p>}
                                {!!lineup?.bench.length && <><h4 className="mt-4 text-xs font-semibold text-text-2">{t('matchDetails.bench')}</h4><ul className="mt-2 space-y-1 text-sm">{lineup.bench.map((player) => <li key={player.id} dir="auto">{player.shirtNumber != null ? `${player.shirtNumber}. ` : ''}{player.name}</li>)}</ul></>}
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <BroadcastInfo match={match} variant="panel" />

            <section className="rounded-2xl border border-border bg-surface-1 p-5">
                <h2 className="font-display text-lg font-bold">{t('matchDetails.info')}</h2>

                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                        <Trophy size={18} className="mt-0.5 shrink-0 text-accent-text" />
                        <div>
                            <dt className="text-xs text-text-2">{t('matchDetails.competition')}</dt>
                            <dd className="mt-1 text-sm font-semibold">{competitionName(match.competition)}</dd>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <MapPin size={18} className="mt-0.5 shrink-0 text-accent-text" />
                        <div>
                            <dt className="text-xs text-text-2">{t('matchDetails.venue')}</dt>
                            <dd className="mt-1 text-sm font-semibold">{match.venue ?? homeVenue ?? t('matchDetails.notAvailable')}</dd>
                            {!match.venue && homeVenue && <p className="mt-1 text-xs text-text-2">{t('matchDetails.homeVenue')}</p>}
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <UserRound size={18} className="mt-0.5 shrink-0 text-accent-text" />
                        <div>
                            <dt className="text-xs text-text-2">{t('matchDetails.referee')}</dt>
                            <dd className="mt-1 text-sm font-semibold" dir="ltr">{match.referee ?? t('matchDetails.notAvailable')}</dd>
                        </div>
                    </div>

                    <div>
                        <dt className="text-xs text-text-2">{t('matchDetails.attendance')}</dt>
                        <dd className="mt-1 text-sm font-semibold tabular-nums">
                            {match.attendance != null ? match.attendance.toLocaleString(dateLocale) : t('matchDetails.notAvailable')}
                        </dd>
                    </div>
                </dl>

                <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-text-3">
                    {t('matchDetails.providerNote')}
                </p>
            </section>
        </div>
    )
}

export default MatchDetailsPage
