export function positionGroup(position?: string): 'goalkeepers' | 'defenders' | 'midfielders' | 'forwards' | 'other' {
    const value = position?.toLowerCase() ?? ''
    if (/goalkeeper|goalie/.test(value)) return 'goalkeepers'
    if (/defen[cs]|back/.test(value)) return 'defenders'
    if (/midfield/.test(value)) return 'midfielders'
    if (/forward|attack|winger|striker|offen[cs]/.test(value)) return 'forwards'
    return 'other'
}

