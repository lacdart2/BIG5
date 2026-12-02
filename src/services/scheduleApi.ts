import type { Match, MatchDetails, MatchLineup, MatchEvent, MatchStatistics, MatchStatus, Team } from '../types/football'
import { LEAGUES } from '../types/league'
import { resolveLeagueEmblem } from '../utils/leagueEmblems'

const FIXTURE_CODES = ['PL', 'PD', 'SA', 'BL1', 'FL1', 'CL']

export const STANDINGS_CODES: Record<string, string> = {
    pl: 'PL',
    laliga: 'PD',
    seriea: 'SA',
    bundesliga: 'BL1',
    ligue1: 'FL1',
    ucl: 'CL',
}

const CODE_TO_CANONICAL_ID: Record<string, number> = Object.fromEntries(
    LEAGUES.map((league) => [STANDINGS_CODES[league.id], league.apiId])
)


export interface TeamPerson {
    id: string
    name: string
    position?: string
    nationality?: string
    dateOfBirth?: string
}

export interface TeamProfile {
    id: string
    name: string
    shortName: string
    tla?: string
    crestUrl?: string
    country?: string
    countryFlag?: string
    founded?: number
    venue?: string
    website?: string
    clubColors?: string
    coach?: {
        name: string
        nationality?: string
    }
    squad: TeamPerson[]
    runningCompetitions: {
        id: number
        name: string
        code: string
        emblem?: string
    }[]
}

interface ScheduleApiTeam {
    id: number
    name: string
    shortName: string | null
    tla?: string | null
    crest?: string | null
    area?: { name?: string | null; flag?: string | null }
    founded?: number | null
    venue?: string | null
    website?: string | null
    clubColors?: string | null
    coach?: { name?: string | null; nationality?: string | null } | null
    squad?: {
        id: number
        name: string
        position?: string | null
        nationality?: string | null
        dateOfBirth?: string | null
    }[]
    runningCompetitions?: {
        id: number
        name: string
        code: string
        emblem?: string | null
    }[]
}

export interface Standing {
    position: number
    team: Team
    played: number
    won: number
    drawn: number
    lost: number
    goalDifference: number
    points: number
}

interface ScheduleApiStanding {
    position: number
    team: { id: number; name: string; tla: string | null; crest: string | null }
    playedGames: number
    won: number
    draw: number
    lost: number
    goalDifference: number
    points: number
}

interface StandingsResponse {
    competition?: { emblem?: string | null }
    standings?: { table: ScheduleApiStanding[] }[]
}

interface ScheduleMatchTeam {
    id: number
    name: string
    shortName: string | null
    crest: string | null
    formation?: string | null
    statistics?: MatchStatistics | null
    lineup?: { id: number; name: string; position?: string | null; shirtNumber?: number | null; photo?: string | null }[] | null
    bench?: { id: number; name: string; position?: string | null; shirtNumber?: number | null; photo?: string | null }[] | null
}

function mapLineup(team: ScheduleMatchTeam): MatchLineup | undefined {
    const mapPlayers = (players: ScheduleMatchTeam['lineup']) => (players ?? []).map((player) => ({
        id: player.id,
        name: player.name,
        position: player.position ?? undefined,
        shirtNumber: player.shirtNumber ?? undefined,
        photo: player.photo ?? undefined,
    }))
    const players = mapPlayers(team.lineup)
    const bench = mapPlayers(team.bench)
    if (!players.length && !bench.length && !team.formation) return undefined
    return { formation: team.formation ?? undefined, players, bench }
}

interface ScheduleApiMatch {
    id: number
    utcDate: string
    status: string
    competition: { id: number; name: string; code: string; emblem?: string | null }
    minute?: number | null
    matchday?: number | null
    venue?: string | null
    attendance?: number | null
    stage?: string | null
    group?: string | null
    lastUpdated?: string | null
    goals?: { minute?: number | null; injuryTime?: number | null; type?: string | null; team?: { name?: string | null } | null; scorer?: { name?: string | null } | null; assist?: { name?: string | null } | null }[] | null
    bookings?: { minute?: number | null; team?: { name?: string | null } | null; player?: { name?: string | null } | null; card?: string | null }[] | null
    substitutions?: { minute?: number | null; team?: { name?: string | null } | null; playerIn?: { name?: string | null } | null; playerOut?: { name?: string | null } | null }[] | null
    referees?: { id?: number; name?: string | null; type?: string | null; nationality?: string | null }[]
    homeTeam: ScheduleMatchTeam
    awayTeam: ScheduleMatchTeam
    score: {
        fullTime: { home: number | null; away: number | null }
    }
}

const LIVE_STATUSES = ['IN_PLAY', 'PAUSED', 'EXTRA_TIME', 'PENALTY_SHOOTOUT']
const FINISHED_STATUSES = ['FINISHED', 'AWARDED']

function mapStatus(status: string): MatchStatus {
    if (LIVE_STATUSES.includes(status)) return 'live'
    if (FINISHED_STATUSES.includes(status)) return 'finished'
    return 'upcoming'
}

function mapMatch(m: ScheduleApiMatch): Match {
    if (m.competition.emblem) setCached(`schedule-emblem:${m.competition.code}`, m.competition.emblem)
    return {
        id: String(m.id),
        status: mapStatus(m.status),
        kickoff: m.utcDate,
        homeTeam: {
            id: String(m.homeTeam.id),
            name: m.homeTeam.name,
            shortName: m.homeTeam.shortName ?? m.homeTeam.name,
            crestUrl: m.homeTeam.crest ?? undefined,
        },
        awayTeam: {
            id: String(m.awayTeam.id),
            name: m.awayTeam.name,
            shortName: m.awayTeam.shortName ?? m.awayTeam.name,
            crestUrl: m.awayTeam.crest ?? undefined,
        },
        homeScore: m.score.fullTime.home,
        awayScore: m.score.fullTime.away,
        competition: m.competition.name,
        competitionEmblem: resolveLeagueEmblem(m.competition.code, m.competition.emblem),
        minute: m.minute ?? undefined,
        matchday: m.matchday ?? undefined,
        leagueApiId: CODE_TO_CANONICAL_ID[m.competition.code] ?? m.competition.id,
    }
}

// ── Short-lived request cache ────────────────────────────────────────
// Applies in development and production. Pending requests are also shared
// across components and StrictMode effect replays within this browser tab.
const CACHE_TTL_MS = 2 * 60 * 1000 // 2 minutes
const TEAM_CACHE_TTL_MS = 30 * 60 * 1000 // team metadata changes slowly
const TEAM_MATCHES_CACHE_TTL_MS = 5 * 60 * 1000
const inFlight = new Map<string, Promise<unknown>>()
const retrying = new Set<string>()
const retryListeners = new Set<() => void>()
let cooldownUntil = 0

export class ScheduleRateLimitError extends Error {
    constructor() {
        super('Still catching up. The data provider is busy; please retry in a minute.')
        this.name = 'ScheduleRateLimitError'
    }
}

/** Distinguish exhausted rate-limit retries from other request failures. */
export function scheduleErrorMessage(error: unknown, fallback: string): string {
    return error instanceof ScheduleRateLimitError ? error.message : fallback
}

export function subscribeScheduleRetry(listener: () => void) {
    retryListeners.add(listener)
    return () => { retryListeners.delete(listener) }
}

export function isScheduleRetrying() {
    return retrying.size > 0
}

function setRetrying(url: string, value: boolean) {
    if (value) retrying.add(url)
    else retrying.delete(url)
    retryListeners.forEach((listener) => listener())
}

/** Honor upstream timing when available; otherwise back off for 15 then 30 seconds. */
function retryDelay(response: Response, attempt: number): number {
    const header = response.headers.get('Retry-After')
    const reset = response.headers.get('X-RequestCounter-Reset')
    const seconds = header === null ? NaN : Number(header)
    const dateDelay = header === null ? NaN : Date.parse(header) - Date.now()
    const resetDelay = reset === null ? NaN : Number(reset) * 1000
    const delay = Number.isFinite(seconds) ? seconds * 1000
        : Number.isFinite(dateDelay) ? dateDelay : resetDelay
    return Math.max(1000, Number.isFinite(delay) ? delay : 15000 * 2 ** attempt)
}

async function fetchWithBackoff(url: string): Promise<Response> {
    try {
        for (let attempt = 0; ; attempt++) {
            while (cooldownUntil > Date.now()) {
                setRetrying(url, true)
                await new Promise((resolve) => setTimeout(resolve, Math.min(cooldownUntil - Date.now(), 60000)))
            }
            const response = await fetch(url)
            if (response.status !== 429) return response
            cooldownUntil = Math.max(cooldownUntil, Date.now() + retryDelay(response, attempt))
            if (attempt >= 2) throw new ScheduleRateLimitError()
            setRetrying(url, true)
        }
    } finally {
        setRetrying(url, false)
    }
}

function getCached<T>(key: string, ttlMs = CACHE_TTL_MS): T | null {
    try {
        const raw = sessionStorage.getItem(key)
        if (!raw) return null
        const { timestamp, data } = JSON.parse(raw)
        if (Date.now() - timestamp > ttlMs) return null
        return data as T
    } catch {
        return null
    }
}

function setCached(key: string, data: unknown) {
    try {
        sessionStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data }))
    } catch {
        // sessionStorage full or unavailable — fail silently, just skip caching
    }
}

/** Reuse competition artwork already returned by fixtures or standings; no extra request. */
export function getLeagueEmblems(): Record<string, string | undefined> {
    return Object.fromEntries(Object.entries(STANDINGS_CODES).map(([id, code]) => [
        id, resolveLeagueEmblem(code, getCached<string>(`schedule-emblem:${code}`)),
    ]))
}

function cachedFetch<T>(url: string, transform: (data: unknown) => T, ttlMs = CACHE_TTL_MS): Promise<T> {
    const cached = getCached<T>(url, ttlMs)
    if (cached !== null) return Promise.resolve(cached)
    const pending = inFlight.get(url)
    if (pending) return pending as Promise<T>

    const request = (async () => {
        const response = await fetchWithBackoff(url)
        if (!response.ok) throw new Error(`Schedule API error: ${response.status}`)
        const result = transform(await response.json())
        setCached(url, result)
        return result
    })().finally(() => { inFlight.delete(url) })
    inFlight.set(url, request)
    return request
}
// ──────────────────────────────────────────────────────────────────────

async function fetchMatchesByDateRange(dateFrom: string, dateTo: string): Promise<Match[]> {
    const url = `/api/schedule?endpoint=matches&dateFrom=${dateFrom}&dateTo=${dateTo}&competitions=${FIXTURE_CODES.join(',')}`

    return cachedFetch(url, (data) => {
        const matches: ScheduleApiMatch[] = (data as { matches?: ScheduleApiMatch[] }).matches ?? []

        const byDate = matches.reduce<Record<string, number>>((counts, match) => {
            const date = match.utcDate.slice(0, 10)
            counts[date] = (counts[date] ?? 0) + 1
            return counts
        }, {})

        const byCompetition = matches.reduce<Record<string, number>>((counts, match) => {
            const code = match.competition.code
            counts[code] = (counts[code] ?? 0) + 1
            return counts
        }, {})

        const championsLeagueMatches = matches.filter((match) => match.competition.code === 'CL')

        console.info('[BIG5 fixtures]', {
            dateFrom,
            dateTo,
            requestedCompetitions: FIXTURE_CODES,
            totalMatches: matches.length,
            matchesByDate: byDate,
            matchesByCompetition: byCompetition,
            championsLeagueCount: championsLeagueMatches.length,
            championsLeagueMatches: championsLeagueMatches.map((match) => ({
                kickoff: match.utcDate,
                home: match.homeTeam.name,
                away: match.awayTeam.name,
                status: match.status,
            })),
        })

        return matches.map(mapMatch)
    })
}

export async function fetchFixtureDiagnostics(): Promise<void> {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const dayAfterTomorrow = new Date(today)
    dayAfterTomorrow.setDate(today.getDate() + 2)

    const todayStr = today.toISOString().slice(0, 10)
    const tomorrowStr = tomorrow.toISOString().slice(0, 10)
    const dayAfterTomorrowStr = dayAfterTomorrow.toISOString().slice(0, 10)

    const matches = await fetchMatchesByDateRange(todayStr, dayAfterTomorrowStr)

    const todayMatches = matches.filter((match) => match.kickoff.slice(0, 10) === todayStr)
    const tomorrowMatches = matches.filter((match) => match.kickoff.slice(0, 10) === tomorrowStr)

    console.info('[BIG5 today/tomorrow diagnostics]', {
        today: {
            date: todayStr,
            total: todayMatches.length,
            championsLeague: todayMatches.filter((match) => match.leagueApiId === 2001).length,
        },
        tomorrow: {
            date: tomorrowStr,
            total: tomorrowMatches.length,
            championsLeague: tomorrowMatches.filter((match) => match.leagueApiId === 2001).length,
        },
    })
}

export function fetchWeekFixtures(): Promise<Match[]> {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)

    const in7Days = new Date()
    in7Days.setDate(today.getDate() + 7)

    const dateFrom = today.toISOString().slice(0, 10)
    const tomorrowStr = tomorrow.toISOString().slice(0, 10)
    const dateTo = in7Days.toISOString().slice(0, 10)

    return fetchMatchesByDateRange(dateFrom, dateTo).then((matches) => {
        const todayMatches = matches.filter((match) => match.kickoff.slice(0, 10) === dateFrom)
        const tomorrowMatches = matches.filter((match) => match.kickoff.slice(0, 10) === tomorrowStr)

        console.info('[BIG5 today/tomorrow diagnostics]', {
            today: {
                date: dateFrom,
                total: todayMatches.length,
                championsLeague: todayMatches.filter((match) => match.leagueApiId === 2001).length,
            },
            tomorrow: {
                date: tomorrowStr,
                total: tomorrowMatches.length,
                championsLeague: tomorrowMatches.filter((match) => match.leagueApiId === 2001).length,
            },
        })

        return matches
    })
}

/** Fetches today's fixtures — used by both Today and Live pages. */
export async function fetchTodayFixtures(): Promise<Match[]> {
    const today = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(today.getDate() + 1)

    const todayStr = today.toISOString().slice(0, 10)
    const tomorrowStr = tomorrow.toISOString().slice(0, 10)

    // football-data.org's dateTo appears to be exclusive, so a single-day
    // range (dateFrom === dateTo) returns zero results even when matches
    // exist. Querying today→tomorrow and filtering client-side avoids
    // that boundary issue reliably.
    const matches = await fetchMatchesByDateRange(todayStr, tomorrowStr)
    return matches.filter((m) => m.kickoff.slice(0, 10) === todayStr)
}

export async function fetchStandings(competitionCode: string): Promise<Standing[]> {
    const url = `/api/schedule?endpoint=competitions/${competitionCode}/standings`

    return cachedFetch(url, (data) => {
        const emblem = (data as StandingsResponse).competition?.emblem
        if (emblem) setCached(`schedule-emblem:${competitionCode}`, emblem)
        const table = (data as StandingsResponse).standings?.[0]?.table ?? []
        return table.map((row) => ({
            position: row.position,
            team: {
                id: String(row.team.id),
                name: row.team.name,
                shortName: row.team.tla ?? row.team.name,
                crestUrl: row.team.crest ?? undefined,
            },
            played: row.playedGames,
            won: row.won,
            drawn: row.draw,
            lost: row.lost,
            goalDifference: row.goalDifference,
            points: row.points,
        }))
    })
}


export async function fetchMatchDetails(matchId: string): Promise<MatchDetails> {
    const url = `/api/schedule?endpoint=matches/${encodeURIComponent(matchId)}`

    return cachedFetch(url, (data) => {
        const match = data as ScheduleApiMatch
        const base = mapMatch(match)
        const mainReferee = match.referees?.find((referee) => referee.type === 'REFEREE') ?? match.referees?.[0]

        const events: MatchEvent[] = [
            ...(match.goals ?? []).map((e): MatchEvent => ({ kind: 'goal', minute: e.minute ?? undefined, injuryTime: e.injuryTime ?? undefined, team: e.team?.name ?? undefined, player: e.scorer?.name ?? undefined, secondaryPlayer: e.assist?.name ?? undefined, detail: e.type ?? undefined })),
            ...(match.bookings ?? []).map((e): MatchEvent => ({ kind: 'booking', minute: e.minute ?? undefined, team: e.team?.name ?? undefined, player: e.player?.name ?? undefined, detail: e.card ?? undefined })),
            ...(match.substitutions ?? []).map((e): MatchEvent => ({ kind: 'substitution', minute: e.minute ?? undefined, team: e.team?.name ?? undefined, player: e.playerIn?.name ?? undefined, secondaryPlayer: e.playerOut?.name ?? undefined })),
        ].sort((a, b) => (a.minute ?? Infinity) - (b.minute ?? Infinity) || (a.injuryTime ?? 0) - (b.injuryTime ?? 0))

        return {
            ...base,
            events,
            homeStatistics: match.homeTeam.statistics ?? undefined,
            awayStatistics: match.awayTeam.statistics ?? undefined,
            venue: match.venue ?? undefined,
            homeLineup: mapLineup(match.homeTeam),
            awayLineup: mapLineup(match.awayTeam),
            attendance: match.attendance ?? undefined,
            referee: mainReferee?.name ?? undefined,
            stage: match.stage ?? undefined,
            group: match.group ?? undefined,
            lastUpdated: match.lastUpdated ?? undefined,
        }
    })
}


export async function fetchTeamProfile(teamId: string): Promise<TeamProfile> {
    const url = `/api/schedule?endpoint=teams/${encodeURIComponent(teamId)}`

    return cachedFetch(url, (data) => {
        const team = data as ScheduleApiTeam
        return {
            id: String(team.id),
            name: team.name,
            shortName: team.shortName ?? team.name,
            tla: team.tla ?? undefined,
            crestUrl: team.crest ?? undefined,
            country: team.area?.name ?? undefined,
            countryFlag: team.area?.flag ?? undefined,
            founded: team.founded ?? undefined,
            venue: team.venue ?? undefined,
            website: team.website ?? undefined,
            clubColors: team.clubColors ?? undefined,
            coach: team.coach?.name ? {
                name: team.coach.name,
                nationality: team.coach.nationality ?? undefined,
            } : undefined,
            squad: (team.squad ?? []).map((person) => ({
                id: String(person.id),
                name: person.name,
                position: person.position ?? undefined,
                nationality: person.nationality ?? undefined,
                dateOfBirth: person.dateOfBirth ?? undefined,
            })),
            runningCompetitions: (team.runningCompetitions ?? []).map((competition) => ({
                id: competition.id,
                name: competition.name,
                code: competition.code,
                emblem: competition.emblem ?? undefined,
            })),
        }
    }, TEAM_CACHE_TTL_MS)
}

export async function fetchTeamMatches(teamId: string): Promise<Match[]> {
    const from = new Date()
    from.setDate(from.getDate() - 60)
    const to = new Date()
    to.setDate(to.getDate() + 60)

    const dateFrom = from.toISOString().slice(0, 10)
    const dateTo = to.toISOString().slice(0, 10)
    const url = `/api/schedule?endpoint=teams/${encodeURIComponent(teamId)}/matches&dateFrom=${dateFrom}&dateTo=${dateTo}&limit=50`

    return cachedFetch(url, (data) => {
        const matches = (data as { matches?: ScheduleApiMatch[] }).matches ?? []
        return matches.map(mapMatch)
    }, TEAM_MATCHES_CACHE_TTL_MS)
}
