import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import GroupTable from '@/features/tournament/components/GroupTable'
import { supabase } from '@/shared/lib/supabaseClient'

export default function Groupes() {
  const [groups, setGroups] = useState([])
  const [playersByGroup, setPlayersByGroup] = useState({})
  const [ungrouped, setUngrouped] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const [{ data: groupRows }, { data: playerRows }] = await Promise.all([
      supabase.from('groups').select('id, name').order('name', { ascending: true }),
      supabase
        .from('profiles')
        .select('pseudo, group_id, total_points, total_damage')
        .eq('status', 'approved'),
    ])

    setGroups(groupRows || [])

    const byGroup = {}
    setUngrouped((playerRows || []).filter((p) => !p.group_id).map((p) => p.pseudo).sort((a, b) => a.localeCompare(b)))
    ;(playerRows || []).filter((p) => p.group_id).forEach((p) => {
      if (!byGroup[p.group_id]) byGroup[p.group_id] = []
      byGroup[p.group_id].push({ pseudo: p.pseudo, points: p.total_points, damage: p.total_damage })
    })
    Object.values(byGroup).forEach((list) => list.sort((a, b) => b.points - a.points || b.damage - a.damage))
    setPlayersByGroup(byGroup)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const channel = supabase
      .channel?.('groupes-live')
      ?.on?.('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, load)
      ?.subscribe?.()
    return () => { if (channel) supabase.removeChannel?.(channel) }
  }, [])

  return (
    <div>

      <section className="py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <span className="eyebrow mb-4">Phase de qualifications</span>
          <h1 className="font-display text-4xl md:text-5xl mb-4 text-ink">Les 10 groupes</h1>
          <p className="text-muted max-w-xl mb-12">
            40 joueurs, 10 groupes de 4, championnat interne. Les résultats construisent le classement ;
            la sélection des 32 finalistes est ensuite effectuée manuellement par l’administration parmi les joueurs approuvés.
          </p>

          {loading ? (
            <div className="flex items-center gap-3 text-muted py-16 justify-center">
              <LoaderCircle className="animate-spin" size={18} /> Chargement des groupes…
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {groups.map((g, i) => (
                <div key={g.id} className="card-reveal" style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }}>
                  <GroupTable name={g.name} players={playersByGroup[g.id] || []} />
                </div>
              ))}
              {groups.length === 0 && (
                <p className="text-muted col-span-full text-center py-16">
                  Les groupes n'ont pas encore été créés côté Supabase.
                </p>
              )}
            </div>
          )}

          {!loading && ungrouped.length > 0 && (
            <div className="card p-5 mt-8">
              <p className="font-semibold text-ink mb-1">Joueurs validés — poule à attribuer ({ungrouped.length})</p>
              <p className="text-xs text-muted mb-3">Inscrits et approuvés, en attente d’affectation à un groupe.</p>
              <div className="flex flex-wrap gap-2">
                {ungrouped.map((n) => <span key={n} className="text-xs font-semibold px-3 py-1 rounded-full bg-surface-soft border border-line">{n}</span>)}
              </div>
            </div>
          )}
        </div>
      </section>

    </div>
  )
}
