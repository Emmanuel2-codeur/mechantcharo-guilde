import { useRef, useState } from 'react'
import { ChevronDown, Crown, Trophy } from 'lucide-react'
import { useReveal } from '@/shared/hooks/useGsapEffects'
import { Page, PageHeader, Spinner } from '@/shared/ui'
import { titleIcon } from '@/features/charodor/titles'
import { useCharoDor } from '@/features/charodor/useCharoDor'

/** Une saison passée : petite carte noire avec le vainqueur ; un clic révèle les gagnants des autres titres. */
function PastSeasonCard({ season, titles }) {
  const [open, setOpen] = useState(false)
  const grandTitle = titles.find((t) => t.code === 'saison')
  const grand = season.records.find((r) => r.title_id === grandTitle?.id)
  const others = titles
    .filter((t) => t.code !== 'saison')
    .map((t) => ({ t, r: season.records.find((r) => r.title_id === t.id) }))
    .filter((o) => o.r)

  return (
    <article className="self-start overflow-hidden rounded-[22px] border border-ink bg-ink text-white">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="block w-full p-5 text-left text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-charo-orange">
        <span className="flex items-center justify-between gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-charo-gradient"><Crown size={17} /></span>
          <span className="truncate rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold">{season.name}</span>
        </span>
        <span className="mt-4 block text-[10px] font-bold uppercase tracking-[0.14em] text-charo-orange">Meilleur joueur de la saison</span>
        <span className="mt-1 block break-words font-display text-2xl leading-tight text-white">{grand?.guild_members?.pseudo || 'Non attribué'}</span>
        {others.length > 0 && (
          <span className="mt-4 flex items-center gap-1.5 border-t border-white/10 pt-3 text-xs font-bold text-white/70">
            {open ? 'Masquer les autres gagnants' : `Voir les autres gagnants (${others.length})`}
            <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </span>
        )}
      </button>
      {open && others.length > 0 && (
        <ul className="space-y-2 border-t border-white/10 px-5 pb-5 pt-4">
          {others.map(({ t, r }) => (
            <li key={t.id} className="rounded-xl bg-white/5 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-white/50">{t.label}</span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <strong className="break-words text-sm">{r.guild_members?.pseudo}</strong>
                {r.value && <span className="text-xs font-bold text-charo-orange">{r.value}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

/** Charo d'Or : les saisons passées en haut (qui s'allongent à chaque clôture), les titres de la saison en cours dessous. */
export default function CharoDor() {
  const ref = useRef(null)
  const { loading, error, titles, groups, hall } = useCharoDor()
  useReveal(ref, [loading])

  const past = groups.filter((g) => g.closed)
  const current = groups.find((g) => !g.closed)
  const holderOf = (titleId) => current?.records.find((r) => r.title_id === titleId)

  return (
    <div ref={ref}>
      <Page>
        <PageHeader
          eyebrow="Hall of fame"
          title="Charo"
          accent="d’Or"
          lead="Les meilleurs de la guilde, titre par titre. Chaque saison terminée est gardée en mémoire : touche le vainqueur pour voir tous les gagnants."
        />

        {loading && <div className="flex justify-center py-16"><Spinner /></div>}
        {!loading && error && <p className="text-muted">Impossible de charger le Charo d’Or pour le moment.</p>}
        {!loading && !error && titles.length === 0 && <p className="text-muted">Les titres du Charo d’Or seront publiés prochainement.</p>}

        {/* Saisons passées : tout en haut */}
        {!loading && !error && past.length > 0 && (
          <section data-reveal className="mb-12">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">Saisons terminées</p>
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {past.map((s) => <PastSeasonCard key={s.key} season={s} titles={titles} />)}
            </div>
          </section>
        )}

        {/* Saison en cours : un titre = une carte, détenteur désigné par les admins */}
        {!loading && !error && titles.length > 0 && (
          <section>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">
              {past.length > 0 ? 'Saison en cours' : 'Les titres'}{current?.name && past.length > 0 ? ` · ${current.name}` : ''}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {titles.map((t, i) => {
                const Icon = titleIcon(t.code)
                const holder = holderOf(t.id)
                const hero = t.code === 'saison'
                return (
                  <article key={t.id} data-reveal={i % 3}
                    className={`rounded-[24px] border bg-white p-5 sm:p-6 ${hero ? 'border-charo-orange/50 ring-1 ring-charo-orange/20' : 'border-line'}`}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-charo-orange/10 text-charo-orange"><Icon size={20} /></span>
                    <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-muted">{t.label}</p>
                    {holder ? (
                      <>
                        <h2 className="mt-1 break-words font-display text-2xl sm:text-3xl">{holder.guild_members?.pseudo}</h2>
                        {holder.value && <p className="mt-1 text-base font-extrabold text-charo-orange">{t.value_hint ? `${t.value_hint} : ` : ''}{holder.value}</p>}
                        {holder.note && <p className="mt-2 text-sm text-muted">{holder.note}</p>}
                      </>
                    ) : (
                      <>
                        <h2 className="mt-1 font-display text-xl text-ink/30 sm:text-2xl">Titre à pourvoir</h2>
                        <p className="mt-1 text-sm text-muted">{t.description}</p>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Hall of Fame : titres multiples au fil des saisons */}
        {!loading && !error && groups.length > 0 && (
          <section data-reveal className="mt-14">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-charo-orange">Hall of Fame</p>
            <p className="mt-1 max-w-2xl text-sm text-muted">Les joueurs qui ont décroché plusieurs titres au fil des saisons.</p>
            {hall.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Personne n’a encore plusieurs titres. Le premier à y entrer apparaîtra ici.</p>
            ) : (
              <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {hall.map((h, i) => (
                  <li key={h.member_id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display ${i === 0 ? 'bg-charo-gradient text-white' : 'bg-surface-soft text-ink'}`}>
                      {i === 0 ? <Trophy size={16} /> : i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{h.pseudo}</p>
                      <p className="text-xs text-muted">{h.titles} titres{h.grand > 0 ? ` · ${h.grand}× meilleur joueur` : ''} · {h.seasons} saison{h.seasons > 1 ? 's' : ''}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </Page>
    </div>
  )
}