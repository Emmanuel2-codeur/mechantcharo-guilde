import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Crown, Trophy, X } from 'lucide-react'
import { supabase } from '@/shared/lib/supabaseClient'
import { useSupabaseQuery } from '@/shared/hooks/useSupabaseQuery'
import { Avatar } from '@/shared/ui'
import { tPath } from '@/app/config'
import { useCharoDor } from '@/features/charodor/useCharoDor'

const nf = (n) => Number(n || 0).toLocaleString('fr-FR')
const n0 = (v) => Number(v) || 0

/** Fenêtre centrée (portail) : fermeture par Échap, clic à côté ou croix. */
function WinnerModal({ onClose, label, name, avatar, subtitle, children }) {
  const closeRef = useRef(null)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  return createPortal(
    <div className="gh-modal-backdrop" onClick={onClose}>
      <div className="gh-modal" role="dialog" aria-modal="true" aria-label={`${label} : ${name}`} onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="gh-modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        <div className="gh-modal-head">
          {avatar !== undefined && <Avatar src={avatar} name={name} size="lg" />}
          <div style={{ minWidth: 0 }}>
            <p className="gh-modal-label">{label}</p>
            <h3 className="gh-modal-name">{name}</h3>
            {subtitle && <p className="gh-modal-sub">{subtitle}</p>}
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function WinnerButton({ icon: Icon, label, name, onClick }) {
  return (
    <button type="button" className="gh-winner" onClick={onClick} aria-haspopup="dialog">
      <span className="gh-winner-icon"><Icon size={18} /></span>
      <span className="gh-winner-text">
        <small>{label}</small>
        <strong>{name}</strong>
      </span>
    </button>
  )
}

/** Vainqueur du Charo d'Or : bouton + fenêtre avec ses titres gagnés. */
function CharoDorWinner() {
  const { titles, groups, defaultKey } = useCharoDor()
  const [open, setOpen] = useState(false)
  const season = groups.find((g) => g.key === defaultKey)
  const grandTitleId = titles.find((t) => t.code === 'saison')?.id
  const grand = season?.records.find((r) => r.title_id === grandTitleId)
  if (!grand) return null
  const won = season.records.filter((r) => r.member_id === grand.member_id)
  const pseudo = grand.guild_members?.pseudo

  return (
    <>
      <WinnerButton icon={Crown} label="Vainqueur du Charo d’Or" name={pseudo} onClick={() => setOpen(true)} />
      {open && (
        <WinnerModal onClose={() => setOpen(false)} label="Vainqueur du Charo d’Or" name={pseudo} subtitle={season.name}>
          <p className="gh-modal-h">Titres gagnés · {won.length}</p>
          <ul className="gh-modal-list">
            {won.map((r) => {
              const t = titles.find((x) => x.id === r.title_id)
              return (
                <li key={r.id}>
                  <span>{t?.label}</span>
                  {r.value && <strong>{t?.value_hint ? `${t.value_hint} : ` : ''}{r.value}</strong>}
                </li>
              )
            })}
          </ul>
          <Link to="/charo-dor" className="gh-modal-link" onClick={() => setOpen(false)}>Voir tous les gagnants <ArrowRight size={16} /></Link>
        </WinnerModal>
      )}
    </>
  )
}

/** Champion du tournoi : bouton (une fois la finale terminée) + fenêtre avec ses statistiques. */
function TournamentWinner() {
  const [open, setOpen] = useState(false)
  const finale = useSupabaseQuery(() => supabase.from('matches')
    .select('id, winner_id, player1_id, score1, score2, score1_retour, score2_retour')
    .eq('phase', 'finale').eq('status', 'completed').not('winner_id', 'is', null).limit(1), [])
  const match = finale.data?.[0]
  const champ = useSupabaseQuery(() => supabase.from('profiles')
    .select('id, pseudo, avatar_url, total_points, total_kills, total_damage, wins, losses, groups(name)')
    .eq('id', match.winner_id).maybeSingle(), [match?.winner_id], { enabled: !!match?.winner_id })
  const p = champ.data
  if (!match || !p) return null

  const first = match.player1_id === match.winner_id
  const mine = n0(first ? match.score1 : match.score2) + n0(first ? match.score1_retour : match.score2_retour)
  const theirs = n0(first ? match.score2 : match.score1) + n0(first ? match.score2_retour : match.score1_retour)
  const stats = [['Victoires', p.wins], ['Défaites', p.losses], ['Kills', p.total_kills], ['Dégâts', p.total_damage], ['Points', p.total_points]]

  return (
    <>
      <WinnerButton icon={Trophy} label="Champion du tournoi" name={p.pseudo} onClick={() => setOpen(true)} />
      {open && (
        <WinnerModal onClose={() => setOpen(false)} label="Champion du tournoi" name={p.pseudo} avatar={p.avatar_url}
          subtitle={`${p.groups?.name ? `Groupe ${p.groups.name} · ` : ''}Finale remportée ${mine}–${theirs}`}>
          <dl className="gh-modal-stats">
            {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{nf(value)}</dd></div>)}
          </dl>
          <Link to={tPath('/bracket')} className="gh-modal-link" onClick={() => setOpen(false)}>Voir le bracket <ArrowRight size={16} /></Link>
        </WinnerModal>
      )}
    </>
  )
}

/** À placer à côté du bouton « Voir les tournois » dans le hero. */
export default function HomeWinners() {
  return (
    <>
      <CharoDorWinner />
      <TournamentWinner />
    </>
  )
}
