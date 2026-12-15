import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { addDays, addMonths, endOfWeek, isSameDay, parseISO, startOfDay, startOfMonth, startOfWeek, subDays } from 'date-fns'
import { ArrowRight, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Clock, Eye, Inbox, Plus, Star, UserPlus, Video, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { MiniCalendrier, VueJour, VueMois, VueSemaine } from '@/modules/consultation/espace-consultant/components/agenda/VuesAgenda'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { genreDe, lienAgenda, rdvDuJour, sessionsDansAgenda, VUES_AGENDA, type ElementAgenda, type VueAgenda } from '@/modules/consultation/espace-consultant/espaceAgenda'
import { Badge } from '@/shared/shadcn/badge'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { RendezVous, StatutRendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative, formaterDate, jourISO } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const FILTRES = ['aVenir', 'aPayer', 'termine', 'annule', 'tous'] as const
type Filtre = (typeof FILTRES)[number]

/**
 * « Agenda & Rendez-vous » (image du client) : les chiffres (aujourd'hui, à venir, nouveaux
 * clients, satisfaction), le planning (Jour, Semaine, Mois) et le petit calendrier du mois,
 * « Ajouter une disponibilité » ; à droite, les prochains rendez-vous, la salle de consultation
 * et les rappels. Vue et jour dans l'adresse (`?vue=semaine&jour=2026-12-14`) ;
 * « Tous les rendez-vous » (`/agenda/liste`) : la liste filtrée par statut.
 */
export function Agenda() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <ContenuAgenda />
    </ChargementDonnees>
  )
}

function ContenuAgenda() {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const moi = useMoiConsultant()
  const { tab } = useParams({ strict: false }) as { tab?: string }
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  if (!moi) return <MessagePage type="404" />
  if (tab === 'liste')
    return (
      <div className="flex flex-col gap-2">
        <EnteteEspace titre={t('tous')} sousTitre={t('tousSous')} miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.agenda() }, { label: t('tous') }]} />
        <Liste rendezVous={rendezVous} />
      </div>
    )
  return <Planning rendezVous={rendezVous} />
}

function Planning({ rendezVous: rdvSeuls }: { rendezVous: RendezVous[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const moi = useMoiConsultant()!
  const services = useCollection('servicesConsultant').filter((s) => s.expertId === moi.id)
  const sessions = useCollection('sessionsFormation').filter((s) => s.expertId === moi.id)
  const inscriptions = useCollection('inscriptionsFormation')
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === moi.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi.id)
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi.id)
  const [params, setParams] = useParametresRecherche()
  const [maintenant] = useState(() => new Date())
  // Le planning montre aussi ses sessions de formation (le consultant les suit avec ses rendez-vous).
  const rendezVous: ElementAgenda[] = [...rdvSeuls, ...sessionsDansAgenda(sessions, services, inscriptions, maintenant)]
  const aujourdhui = startOfDay(maintenant)
  const aVenir = rendezVous.filter((r) => occupe(r) && parseISO(r.quand) >= maintenant).sort((a, b) => a.quand.localeCompare(b.quand))
  // Le jour affiché : celui de l'adresse, sinon aujourd'hui s'il a des rendez-vous, sinon le jour du prochain.
  const jourAdresse = params.get('jour')
  const jour = jourAdresse ? startOfDay(parseISO(jourAdresse)) : rdvDuJour(rendezVous, aujourdhui).length || !aVenir[0] ? aujourdhui : startOfDay(parseISO(aVenir[0].quand))
  const vue: VueAgenda = VUES_AGENDA.find((v) => v === params.get('vue')) ?? 'jour'
  const [mois, setMois] = useState(() => startOfMonth(jour))
  const aller = (j: Date, v: VueAgenda = vue) => {
    setMois(startOfMonth(j))
    setParams((p) => (p.set('jour', jourISO(j)), v === 'jour' ? p.delete('vue') : p.set('vue', v), p))
  }
  const pas = (sens: 1 | -1) => aller(vue === 'jour' ? addDays(jour, sens) : vue === 'semaine' ? addDays(jour, 7 * sens) : addMonths(jour, sens))
  const genre = (r: ElementAgenda) => genreDe(r, services)
  const libelle =
    vue === 'jour'
      ? formaterDate(jour, 'jourCourt')
      : vue === 'semaine'
        ? `${formaterDate(startOfWeek(jour, { weekStartsOn: 1 }), 'jourMois')} – ${formaterDate(endOfWeek(jour, { weekStartsOn: 1 }), 'abregee')}`
        : formaterDate(jour, 'moisAnnee')

  // Les chiffres de l'image : aujourd'hui, à venir, nouveaux clients (30 jours), satisfaction.
  const premiere = new Map<string, string>()
  for (const x of [...rdvSeuls, ...demandes]) if (!premiere.has(x.clientCompteId) || x.le < premiere.get(x.clientCompteId)!) premiere.set(x.clientCompteId, x.le)
  const nouveaux = [...premiere.values()].filter((le) => parseISO(le) >= subDays(maintenant, 30)).length
  const note = avis.length ? Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10 : 0
  // Les rappels : le prochain rendez-vous, les rendez-vous à payer, les demandes à traiter, les disponibilités.
  const aPayer = rdvSeuls.filter((r) => r.statut === 'aPayer').length
  const nouvelles = demandes.filter((d) => d.statut === 'envoyee').length
  const rappels = [
    aVenir[0] && { id: 'prochain', icone: Clock, ton: 'vert' as const, titre: t('rappels.prochain', { quand: dateRelative(aVenir[0].quand) }), detail: aVenir[0].titre, vers: lienAgenda(aVenir[0]) },
    aPayer > 0 && { id: 'payer', icone: Wallet, ton: 'ambre' as const, titre: t('rappels.aPayer', { count: aPayer }), detail: t('rappels.aPayerTexte'), vers: `${ROUTES.espaceConsultant.agenda('liste')}?statut=aPayer` },
    nouvelles > 0 && { id: 'demandes', icone: Inbox, ton: 'bleu' as const, titre: t('rappels.demandes', { count: nouvelles }), detail: t('rappels.demandesTexte'), vers: ROUTES.espaceConsultant.demandes },
    !dispo && { id: 'dispo', icone: CalendarDays, ton: 'orange' as const, titre: t('rappels.dispo'), detail: t('rappels.dispoTexte'), vers: ROUTES.espaceConsultant.disponibilites },
  ].filter((x) => !!x)
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button asChild variant="secondary">
            <Lien to={ROUTES.consultant(moi.id)}>
              <Eye aria-hidden /> {t('pagePublique')}
            </Lien>
          </Button>
        }
      />
      <Grille colonnes="quatre">
        <TuileChiffre icone={CalendarCheck} ton="bleu" nom={t('chiffres.aujourdhui')} valeur={num(rdvDuJour(rendezVous, aujourdhui).length)} />
        <TuileChiffre icone={Clock} ton="violet" nom={t('chiffres.prochains')} valeur={num(aVenir.length)} />
        <TuileChiffre icone={UserPlus} ton="vert" nom={t('chiffres.nouveaux')} valeur={num(nouveaux)} detail={t('chiffres.trenteJours')} />
        <TuileChiffre icone={Star} ton="ambre" nom={t('chiffres.satisfaction')} valeur={avis.length ? `${num(note)}/5` : '—'} detail={avis.length ? t('chiffres.avis', { count: avis.length }) : undefined} />
      </Grille>
      <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_300px]">
        <CartePro titre={t('planning')} titreMasque>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1">
              <Button variant="outline" size="icon-sm" aria-label={t('precedent')} onClick={() => pas(-1)}>
                <ChevronLeft />
              </Button>
              <b className="min-w-[150px] text-center text-sm text-foreground first-letter:uppercase">{libelle}</b>
              <Button variant="outline" size="icon-sm" aria-label={t('suivant')} onClick={() => pas(1)}>
                <ChevronRight />
              </Button>
            </span>
            <Button variant="ghost" size="sm" disabled={isSameDay(jour, aujourdhui)} onClick={() => aller(aujourdhui)}>
              {t('aujourdhui')}
            </Button>
            <RangeePuces ariaLabel={t('vueAria')} valeur={vue} onChange={(v) => aller(jour, v)} options={VUES_AGENDA.map((v) => ({ valeur: v, libelle: t(`vues.${v}`) }))} />
            <Button asChild variant="secondary" size="sm" className="ml-auto">
              <Lien to={ROUTES.espaceConsultant.disponibilites}>
                <Plus aria-hidden /> {t('ajouterDisponibilite')}
              </Lien>
            </Button>
          </div>
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
            <div className="min-w-0">
              {vue === 'jour' && <VueJour jour={jour} rendezVous={rendezVous} dispo={dispo} genreDe={genre} />}
              {vue === 'semaine' && <VueSemaine jour={jour} aujourdhui={aujourdhui} rendezVous={rendezVous} onJour={(d) => aller(d, 'jour')} />}
              {vue === 'mois' && <VueMois jour={jour} aujourdhui={aujourdhui} rendezVous={rendezVous} genreDe={genre} onJour={(d) => aller(d, 'jour')} />}
            </div>
            <MiniCalendrier mois={mois} jour={jour} aujourdhui={aujourdhui} rendezVous={rendezVous} dispo={dispo} genreDe={genre} onMois={setMois} onJour={(d) => aller(d, 'jour')} />
          </div>
        </CartePro>
        <div className="flex flex-col gap-2">
          <CartePro
            titre={t('prochains')}
            action={
              <Button asChild variant="link" size="sm">
                <Lien to={ROUTES.espaceConsultant.agenda('liste')}>
                  {t('voirTout')} <ArrowRight aria-hidden />
                </Lien>
              </Button>
            }
          >
            {aVenir.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('aucunProchain')}</p>
            ) : (
              <ul className="flex flex-col">
                {aVenir.slice(0, 3).map((r) => (
                  <li key={r.id} className="border-t border-border first:border-t-0">
                    <Lien to={lienAgenda(r)} className="flex items-start gap-3 py-2.5 no-underline hover:bg-row-hover">
                      <span className="flex w-[52px] flex-none flex-col">
                        <b className="text-sm text-foreground">{formaterDate(r.quand, 'heure')}</b>
                        <span className="text-xs text-muted-foreground">{formaterDate(r.quand, 'jourMois')}</span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <b className="text-sm break-words text-foreground">{r.titre}</b>
                        <span className="text-xs text-muted-foreground">{r.session ? t('sessionPlaces', { n: r.session.prises, places: r.session.places }) : r.clientNom}</span>
                        {r.session ? <Badge variant="violet" className="self-start">{t('session')}</Badge> : <BadgeRendezVous statut={r.statut} />}
                      </span>
                    </Lien>
                  </li>
                ))}
              </ul>
            )}
          </CartePro>
          <CartePro titre={t('salle.titre')}>
            <p className="text-sm text-muted-foreground">{t('salle.texte')}</p>
            <Button asChild className="self-start">
              <Lien to={ROUTES.espaceConsultant.salle}>
                <Video aria-hidden /> {t('salle.rejoindre')}
              </Lien>
            </Button>
          </CartePro>
          <CartePro titre={t('rappels.titre')}>
            {rappels.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('rappels.aucun')}</p>
            ) : (
              <div>
                {rappels.map((x) => (
                  <Lien key={x.id} to={x.vers} className="block no-underline hover:bg-row-hover">
                    <Rangee compacte debut={<Pastille icone={x.icone} ton={x.ton} carree />} titre={x.titre} detail={x.detail} />
                  </Lien>
                ))}
              </div>
            )}
          </CartePro>
        </div>
      </div>
    </div>
  )
}

/** « Tous les rendez-vous » : la liste filtrée par statut (à venir, à payer, terminés, annulés, tous). */
function Liste({ rendezVous }: { rendezVous: RendezVous[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const [params, setParams] = useParametresRecherche()
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'aVenir'
  const garde = (f: Filtre, r: RendezVous) => (f === 'tous' ? true : f === 'aVenir' ? occupe(r) : r.statut === (f as StatutRendezVous))
  const liste = rendezVous.filter((r) => garde(filtre, r)).sort((a, b) => (filtre === 'aVenir' || filtre === 'aPayer' ? a.quand.localeCompare(b.quand) : b.quand.localeCompare(a.quand)))
  return (
    <CartePro>
      <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'aVenir' ? p.delete('statut') : p.set('statut', f), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: rendezVous.filter((r) => garde(f, r)).length }) }))} />
      {liste.length === 0 ? (
        <EmptyState icone={CalendarDays} titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
      ) : (
        <ul className="border-t border-border">
          {liste.map((r) => (
            <LigneRdv key={r.id} r={r} avecJour />
          ))}
        </ul>
      )}
    </CartePro>
  )
}
