import { Crown, Star } from 'lucide-react'

/** Petit badge à côté d'un pseudo : couronne = grand vainqueur de la saison, étoile = gagnant d'un titre. */
export default function CharoDorBadge({ info, className = '' }) {
  if (!info) return null
  const title = info.grand ? 'Charo d’Or — Meilleur joueur de la saison' : `Charo d’Or — gagnant de ${info.count} titre${info.count > 1 ? 's' : ''}`
  return (
    <span title={title} aria-label={title}
      className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-1.5 text-[10px] font-extrabold align-middle ${info.grand ? 'bg-charo-gradient text-white' : 'bg-charo-orange/10 text-charo-orange'} ${className}`}>
      {info.grand ? <Crown size={11} /> : <Star size={11} />}
      {info.grand ? 'Charo d’Or' : info.count > 1 ? `×${info.count}` : null}
    </span>
  )
}
