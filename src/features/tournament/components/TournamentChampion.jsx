import { Link } from 'react-router-dom'
import { ArrowRight, Trophy } from 'lucide-react'
import { supabase } from '@/shared/lib/supabaseClient'
import { useSupabaseQuery } from '@/shared/hooks/useSupabaseQuery'
import { Avatar } from '@/shared/ui'
import { TOURNAMENTS, tPath } from '@/app/config'

const nf = (n) => Number(n || 0).toLocaleString('fr-FR')

/** Le vainqueur du tournoi, avec ses statistiques, sur l'accueil. N'apparaît qu'une fois la finale terminée. */
export default function TournamentChampion() {
  const finale = useSupabaseQuery(() => supabase.from('matches')
    .select('id, winner_id, player1_id, player2_id, score1, score2, score1_retour, score2_retour')
    .eq('phase', 'finale').eq('status', 'completed').not('winner_id', 'is', null).limit(1), [])
  const match = finale.data?.[0]
  const champ = useSupabaseQuery(() => supabase.from('profiles')
    .select('id, pseudo, avatar_url, total_points, total_kills, total_damage, wins, losses, groups(name)')
    .eq('id', match.winner_id).maybeSingle(), [match?.winner_id], { enabled: !!match?.winner_id })
  const p = champ.data
  if (!match || !p) return null

  const first = match.player1_id === match.winner_id
  const n = (v) => Number(v) || 0
  const mine = n(first ? match.score1 : match.score2) + n(first ? match.score1_retour : match.score2_retour)
  const theirs = n(first ? match.score2 : match.score1) + n(first ? match.score2_retour : match.score1_retour)
  const stats = [['Victoires', p.wins], ['Défaites', p.losses], ['Kills', p.total_kills], ['Dégâts', p.total_damage], ['Points', p.total_points]]
  const tournament = TOURNAMENTS[0]?.title || 'le tournoi'

  return (
    <section className="gh-section" style={{ paddingBottom: 0 }}>
      <div className="gh-wrap">
        <div className="gh-card gh-card-dark gh-champ" data-reveal style={{ minHeight: 0 }}>
          <div className="gh-champ-head">
            <Avatar src={p.avatar_url} name={p.pseudo} size="lg" />
            <div style={{ minWidth: 0 }}>
              <span className="gh-label"><Trophy size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Champion · {tournament}</span>
              <h3 style={{ marginBottom: 0, overflowWrap: 'anywhere' }}>{p.pseudo}</h3>
              <p style={{ marginTop: '.4rem' }}>
                {p.groups?.name ? `Groupe ${p.groups.name} · ` : ''}Finale remportée {mine}–{theirs}
              </p>
            </div>
          </div>
          <dl className="gh-champ-stats">
            {stats.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{nf(value)}</dd></div>
            ))}
          </dl>
          <Link to={tPath('/bracket')} className="gh-more" style={{ position: 'relative', zIndex: 1 }}>Voir le bracket <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  )
}
