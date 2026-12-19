import { useMemo } from 'react'
import { supabase } from '@/shared/lib/supabaseClient'
import { useSupabaseQuery } from '@/shared/hooks/useSupabaseQuery'

const COLS = 'id, title_id, member_id, value, season, note, is_current, awarded_at, guild_members(pseudo)'

// Charge tous les enregistrements. Si la colonne season_id n'existe pas encore (sql/guild/10 pas exécuté),
// on retombe sur la requête d'avant : la page continue de fonctionner, sans saisons archivées.
async function loadRecords() {
  const full = await supabase.from('charo_dor_records').select(`${COLS}, season_id`).order('awarded_at', { ascending: false })
  if (!full.error) return full
  return supabase.from('charo_dor_records').select(COLS).order('awarded_at', { ascending: false })
}

/**
 * Charo d'Or par saison.
 *  - groups : [{ key, name, closed, records }] — la saison en cours d'abord, puis les saisons clôturées (récentes d'abord)
 *  - defaultKey : la dernière saison clôturée, sinon la saison en cours (les détenteurs actuels)
 *  - hall : les joueurs avec 2 titres ou plus, toutes saisons confondues
 *  - winners : Map member_id (et « p:pseudo ») → { grand, count } pour la saison affichée par défaut (badges)
 */
export function useCharoDor() {
  const titles = useSupabaseQuery(() => supabase.from('charo_dor_titles').select('*').order('sort_order'), [])
  const records = useSupabaseQuery(loadRecords, [])
  const seasons = useSupabaseQuery(() => supabase.from('charo_dor_seasons').select('id, name, closed_at').order('closed_at', { ascending: false }), [])

  const model = useMemo(() => {
    const T = titles.data || []
    const R = records.data || []
    const code = (r) => T.find((t) => t.id === r.title_id)?.code
    const closed = (seasons.error ? [] : seasons.data || []).map((s) => ({
      key: s.id, name: s.name, closed: true, closedAt: s.closed_at, records: R.filter((r) => r.season_id === s.id),
    }))
    const cur = R.filter((r) => r.is_current && !r.season_id)
    const curName = cur.find((r) => code(r) === 'saison')?.season
    const groups = [...(cur.length ? [{ key: 'current', name: curName || 'Saison en cours', closed: false, records: cur }] : []), ...closed]
    const defaultKey = closed[0]?.key || (cur.length ? 'current' : null)

    const counts = new Map()
    R.filter((r) => r.season_id || r.is_current).forEach((r) => {
      const c = counts.get(r.member_id) || { member_id: r.member_id, pseudo: r.guild_members?.pseudo || '?', titles: 0, grand: 0, seasons: new Set() }
      c.titles += 1
      if (code(r) === 'saison') c.grand += 1
      c.seasons.add(r.season_id || 'current')
      counts.set(r.member_id, c)
    })
    const hall = [...counts.values()].filter((c) => c.titles >= 2)
      .map((c) => ({ ...c, seasons: c.seasons.size }))
      .sort((a, b) => b.titles - a.titles || b.grand - a.grand || a.pseudo.localeCompare(b.pseudo))

    const winners = new Map()
    const def = groups.find((g) => g.key === defaultKey)
    ;(def?.records || []).forEach((r) => {
      const prev = winners.get(r.member_id) || { grand: false, count: 0 }
      const info = { grand: prev.grand || code(r) === 'saison', count: prev.count + 1 }
      winners.set(r.member_id, info)
      if (r.guild_members?.pseudo) winners.set(`p:${r.guild_members.pseudo.toLowerCase()}`, info)
    })
    return { titles: T, groups, defaultKey, hall, winners, code }
  }, [titles.data, records.data, seasons.data, seasons.error])

  return {
    ...model,
    loading: titles.loading || records.loading,
    error: titles.error || records.error,
    refetch: () => { titles.refetch(); records.refetch(); seasons.refetch() },
  }
}
