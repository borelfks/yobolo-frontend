import { useState } from 'react'
import { parseISO, subDays } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Package, Plus, Presentation } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { ModesIntervention, PaveService, TypeService } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BandeauVerification, ConfirmerRetrait, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import type { ServiceConsultant } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { TYPES_SERVICE } from '@/shared/utils/consultation'
import { fcfa, num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

const FILTRES = ['tous', ...TYPES_SERVICE] as const

/**
 * « Mes services » (canevas, page 5) : ses consultations, formations et packs,
 * publiés tout de suite (pas de brouillon). Chacun se met en ligne ou se
 * désactive (interrupteur), se modifie, se supprime ; un service masqué par
 * YIBOLO le dit. En haut, ses chiffres sur 30 jours (réservations, formations
 * réservées, revenus nets, satisfaction) ; sur chaque service, ses réservations
 * (une formation : ses sessions à venir et « Sessions »).
 * Filtre par type dans l'adresse.
 */
export function ServicesConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Services />
    </ChargementDonnees>
  )
}

function Services() {
  const { t } = useTranslation('consultant', { keyPrefix: 'services' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const services = useCollection('servicesConsultant')
    .filter((s) => s.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  const [params, setParams] = useParametresRecherche()
  const filtre = FILTRES.find((f) => f === params.get('type')) ?? 'tous'
  const [aSupprimer, setASupprimer] = useState<ServiceConsultant | null>(null)
  // Les réservations (rendez-vous non annulés), ses paiements reçus et ses avis.
  const reservations = useCollection('rendezVous').filter((r) => r.expertId === moi?.id && r.statut !== 'annule')
  const paiements = useCollection('paiementsConsultation').filter((p) => p.expertId === moi?.id && p.statut === 'paye')
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi?.id)
  // Les inscriptions aux sessions de ses formations, et ses sessions à venir.
  const inscriptions = useCollection('inscriptionsFormation').filter((i) => i.expertId === moi?.id && i.statut === 'inscrite')
  const sessions = useCollection('sessionsFormation').filter((s) => s.expertId === moi?.id && s.statut === 'ouverte')
  // Le début de la période de 30 jours, fixé à l'ouverture de la page.
  const [depuis] = useState(() => subDays(new Date(), 30))
  const [maintenant] = useState(() => new Date())
  if (!moi) return <MessagePage type="404" />

  const nombre = (f: (typeof FILTRES)[number]) => (f === 'tous' ? services.length : services.filter((s) => s.type === f).length)
  const liste = services.filter((s) => filtre === 'tous' || s.type === filtre)
  const recentes = reservations.filter((r) => parseISO(r.le) >= depuis)
  const revenus = paiements.filter((p) => parseISO(p.le) >= depuis).reduce((n, p) => n + p.montant - p.commission, 0)
  const note = avis.length ? Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10 : 0
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.reservations'), valeur: num(recentes.length), to: ROUTES.espaceConsultant.agenda('liste') },
    { nom: t('chiffres.formations'), valeur: num(inscriptions.filter((i) => parseISO(i.le) >= depuis).length) },
    { nom: t('chiffres.revenus'), valeur: fcfa(revenus), detail: t('chiffres.revenusDetail') },
    { nom: t('chiffres.satisfaction'), valeur: avis.length ? `★ ${num(note)}` : '—', detail: avis.length ? t('chiffres.avis', { count: avis.length }) : t('chiffres.sansAvis') },
  ]
  const nbReservations = (s: ServiceConsultant) => reservations.filter((r) => r.serviceId === s.id).length
  const nbSessions = (s: ServiceConsultant) => sessions.filter((x) => x.serviceId === s.id && parseISO(x.quand) > maintenant).length
  const basculer = async (s: ServiceConsultant, actif: boolean) => {
    try {
      await data.update('servicesConsultant', s.id, { actif })
      toast.success(actif ? t('misEnLigne') : t('misHorsLigne'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  const supprimer = async (s: ServiceConsultant) => {
    setASupprimer(null)
    try {
      await data.remove('servicesConsultant', s.id)
      toast.success(t('supprime'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <span className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Lien to={ROUTES.espaceConsultant.nouveauService('pack')}>
                <Package aria-hidden /> {t('creerPack')}
              </Lien>
            </Button>
            <Button asChild variant="secondary">
              <Lien to={ROUTES.espaceConsultant.nouveauService('formation')}>
                <Presentation aria-hidden /> {t('creerFormation')}
              </Lien>
            </Button>
            <Button asChild>
              <Lien to={ROUTES.espaceConsultant.nouveauService()}>
                <Plus aria-hidden /> {t('creerService')}
              </Lien>
            </Button>
          </span>
        }
      />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      {services.length === 0 ? (
        <EmptyState
          titre={t('vide')}
          texte={t('videTexte')}
          action={
            <Button asChild>
              <Lien to={ROUTES.espaceConsultant.nouveauService()}>{t('creerService')}</Lien>
            </Button>
          }
        />
      ) : (
        <CartePro>
          <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'tous' ? p.delete('type') : p.set('type', f), p))} options={FILTRES.filter((f) => f === 'tous' || nombre(f) > 0).map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: nombre(f) }) }))} />
          {liste.length === 0 ? (
            <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('videFiltre')}</p>
          ) : (
            <ul>
              {liste.map((s) => (
                <LigneService key={s.id} s={s} reservations={nbReservations(s)} sessions={nbSessions(s)} masque={masques.has(`servicesConsultant:${s.id}`)} onBasculer={(a) => void basculer(s, a)} onSupprimer={() => setASupprimer(s)} />
              ))}
            </ul>
          )}
        </CartePro>
      )}
      <ConfirmerRetrait
        ouverte={!!aSupprimer}
        titre={t('supprimerTitre')}
        texte={t('supprimerTexte', { titre: aSupprimer?.titre ?? '' })}
        garder={t('garder')}
        retirer={t('supprimer')}
        onFermer={() => setASupprimer(null)}
        onConfirmer={() => aSupprimer && void supprimer(aSupprimer)}
      />
    </div>
  )
}

/** Une ligne de « Mes services » : type, titre, prix, durée et modes ; « En ligne » (interrupteur), Modifier, Supprimer. */
function LigneService({ s, reservations, sessions, masque, onBasculer, onSupprimer }: { s: ServiceConsultant; reservations: number; /** Une formation : ses sessions à venir. */ sessions: number; masque: boolean; onBasculer: (actif: boolean) => void; onSupprimer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'services' })
  const { prix, dureeDe } = useTextesService()
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3.5 sm:flex-nowrap">
      <PaveService type={s.type} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <TypeService s={s} />
          {masque && <Badge variant="red">{t('masque')}</Badge>}
        </span>
        <b className="text-base break-words text-foreground">{s.titre}</b>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">
          <b className="font-bold text-foreground">{prix(s)}</b>
          <span>{dureeDe(s)}</span>
          <ModesIntervention modes={s.modes} />
          <span>{s.type === 'formation' ? t('sessionsAVenir', { count: sessions }) : t('reservations', { count: reservations })}</span>
        </span>
      </div>
      <span className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-meta font-semibold text-foreground-soft">
          <Switch checked={s.actif} onCheckedChange={onBasculer} aria-label={t('actifAria', { titre: s.titre })} />
          {s.actif ? t('enLigne') : t('desactive')}
        </label>
        {s.type === 'formation' && (
          <Button asChild size="sm">
            <Lien to={ROUTES.espaceConsultant.sessions(s.id)}>{t('sessions')}</Lien>
          </Button>
        )}
        <Button asChild size="sm" variant="secondary">
          <Lien to={ROUTES.espaceConsultant.modifierService(s.id)}>{t('modifier')}</Lien>
        </Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={onSupprimer}>
          {t('supprimer')}
        </Button>
      </span>
    </li>
  )
}
