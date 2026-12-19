import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, House, LoaderCircle, LogOut, Menu, ShieldCheck, UserRound } from 'lucide-react'
import { GUILD_LINKS } from '@/app/config'
import { useAccess } from '@/features/auth/useAccess'
import MemberProfileEditor from '@/features/auth/MemberProfileEditor'
import GuildApplicationCard from '@/features/auth/GuildApplicationCard'
import { peekNext, clearNext } from '@/features/auth/redirect'
import { signOut, supabase } from '@/shared/lib/supabaseClient'

export default function Profil() {
  const navigate = useNavigate()
  const { isMember } = useAccess()
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [pseudo, setPseudo] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const load = async () => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !sessionData.session) {
        if (mounted) {
          setError('Aucune session active. Retourne à la page de connexion.')
          setLoading(false)
        }
        return
      }

      const currentSession = sessionData.session
      if (mounted) setSession(currentSession)

      // Retour vers la page demandée avant la connexion (ex. un tournoi)
      const next = peekNext()
      if (next) { clearNext(); navigate(next, { replace: true }); return }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, pseudo, ff_uid, role, status, total_points, total_damage, wins, losses, groups(name)')
        .eq('id', currentSession.user.id)
        .single()

      if (profileError) {
        if (mounted) setError(profileError.message)
      } else if (mounted) {
        setProfile(data)
        setPseudo(data.pseudo || '')
      }

      if (mounted) setLoading(false)
    }

    load()

    return () => {
      mounted = false
    }
  }, [])

  const saveProfile = async (event) => {
    event.preventDefault()
    const cleanPseudo = pseudo.trim()

    if (cleanPseudo.length < 3) {
      setError('Ton pseudo doit contenir au moins 3 caractères.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ pseudo: cleanPseudo })
      .eq('id', session.user.id)
      .select('id, pseudo, ff_uid, role, status, total_points, total_damage, wins, losses, groups(name)')
      .single()

    if (updateError) {
      setError(
        updateError.code === '23505'
          ? 'Ce pseudo est déjà utilisé. Choisis-en un autre.'
          : updateError.message
      )
    } else {
      setProfile(data)
      setPseudo(data.pseudo)
      setMessage('Ton pseudo a bien été enregistré. Il reste en attente de validation par l’administration.')
    }

    setSaving(false)
  }

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/connexion'
  }

  return (
    <div className="flex-1 flex flex-col bg-white">

      <main className="flex-1 py-14 lg:py-20">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <div className="mb-8">
            <span className="eyebrow mb-4"><UserRound size={13} /> Mon profil</span>
            <h1 className="font-display text-4xl md:text-5xl text-ink mb-3">
              Prépare ton inscription
            </h1>
            <p className="text-muted">
              Ton email identifie ton compte. Le pseudo que tu renseignes sera utilisé
              dans le classement après validation par l’administration.
            </p>
          </div>

          {loading && (
            <div className="card p-8 flex items-center justify-center gap-3 text-muted">
              <LoaderCircle className="animate-spin" size={20} /> Chargement du profil…
            </div>
          )}

          {!loading && !session && (
            <div className="card p-8">
              <p className="text-muted">{error}</p>
              <a href="/connexion" className="btn-primary mt-5">Se connecter</a>
            </div>
          )}

          {!loading && session && profile && (
            <div className="space-y-6">
              {/* Où aller maintenant ? Les mêmes pages que le menu ☰, visibles tout de suite */}
              <section className="card p-5 md:p-6" aria-label="Pages du site">
                <p className="font-display text-xl text-ink">Bienvenue ! Où veux-tu aller ?</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                  Tu retrouves tout le site dans le menu <Menu size={15} className="shrink-0 text-ink" /> en haut à droite.
                </p>
                <Link to="/" className="btn-primary mt-4 w-full sm:w-auto"><House size={16} /> Aller à l’accueil</Link>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {GUILD_LINKS.filter((l) => l.to !== '/' && (!l.members || isMember)).map((l) => (
                    <Link key={l.to} to={l.to}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 py-3 text-sm font-semibold text-ink transition-colors hover:border-charo-orange hover:text-charo-orange">
                      <span className="truncate">{l.label}</span><ArrowRight size={14} className="shrink-0" />
                    </Link>
                  ))}
                </div>
              </section>

              {profile?.status === 'approved' ? <MemberProfileEditor /> : <GuildApplicationCard />}
              <form onSubmit={saveProfile} className="card p-6 md:p-8">
                <label className="block">
                  <span className="block text-sm font-bold text-ink mb-2">Ton pseudo</span>
                  <input
                    value={pseudo}
                    onChange={(event) => setPseudo(event.target.value)}
                    minLength={3}
                    maxLength={30}
                    required
                    className="w-full rounded-xl border border-line px-4 py-3.5 outline-none focus:border-charo-orange"
                    placeholder="Ex. CHARO_X"
                  />
                </label>

                <p className="mt-3 text-xs text-muted">
                  Email connecté : {session.user.email}
                </p>

                <button type="submit" disabled={saving} className="btn-primary mt-6">
                  {saving ? 'Enregistrement…' : 'Enregistrer mon pseudo'}
                </button>
              </form>

              <div className="card p-6 md:p-8">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-charo-orange/10 text-charo-orange flex items-center justify-center">
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg text-ink">Statut de l’inscription</h2>
                    <p className="text-sm text-muted mt-1">
                      {profile.status === 'approved'
                        ? 'Ton inscription est validée. Tu apparais dans le classement.'
                        : profile.status === 'rejected'
                          ? 'Ton inscription a été refusée. Contacte l’administration.'
                          : 'Ton inscription est en attente. Elle apparaîtra dans le classement après approbation.'}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-charo-orange/10 px-3 py-1.5 text-sm font-bold text-charo-orange">
                      {profile.status === 'approved' && <CheckCircle2 size={15} />}
                      {profile.status === 'approved' ? 'Approuvé' : profile.status === 'rejected' ? 'Refusé' : 'En attente'}
                    </div>
                  </div>
                </div>
              </div>

              {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}
              {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

              <div className="flex flex-wrap gap-3">
                <Link to="/" className="btn-primary"><House size={16} /> Retour à l’accueil</Link>
                <button type="button" onClick={handleSignOut} className="btn-outline">
                  <LogOut size={16} /> Se déconnecter
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

    </div>
  )
}
