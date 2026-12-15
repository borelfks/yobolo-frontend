import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays, Clock, MapPin, Users, Video, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FenetrePaiement } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BadgeSession } from '@/shared/blocs/BadgesConsultation'
import { Fait, TitreCarte } from '@/shared/blocs/Fiche'
import { AccueilSalle, AppelSalle, Conversation } from '@/shared/blocs/Salle'
import type { Compte, ServiceConsultant, SessionFormation } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { etatSession, inscritsDe, inscrire } from '@/shared/utils/formations'
import { dateEtHeure } from '@/shared/utils/reservations'

/**
 * Ce qu'on sait d'une session de formation : la date, la durée, en ligne ou
 * le lieu, les places (restantes, ou les inscrits pour le consultant), le prix
 * d'une place. Un seul bloc pour la page de la formation, « Mes formations »
 * et les sessions du consultant.
 */
export function FaitsSession({ s, places, colonnes = 2 }: { s: SessionFormation; /** Le texte des places (« 12 places restantes », « 18 inscrits sur 30 »). */ places?: string; colonnes?: 2 | 3 }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { duree } = useTextesService()
  return (
    <div className={colonnes === 3 ? 'grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-3' : 'grid grid-cols-2 gap-2 sm:gap-2.5'}>
      <Fait icone={<CalendarDays />} libelle={t('quand')} valeur={dateEtHeure(s.quand)} />
      <Fait icone={<Clock />} libelle={t('duree')} valeur={duree(s.duree)} />
      <Fait icone={s.mode === 'enLigne' ? <Video /> : <MapPin />} libelle={t('lieu')} valeur={<span className="[overflow-wrap:anywhere]">{s.mode === 'enLigne' ? t('enLigne') : s.adresse || t('presentiel')}</span>} />
      <Fait icone={<Wallet />} libelle={t('prixPlace')} valeur={fcfa(s.prix)} />
      {places && <Fait icone={<Users />} libelle={t('places')} valeur={places} />}
    </div>
  )
}

/** La vignette d'une session dans une liste « Mon compte » (à la place d'une photo) : le jour, le mois, l'heure. */
export function VignetteDate({ quand, annulee = false }: { quand: string; annulee?: boolean }) {
  return (
    <span aria-hidden className={cn('flex size-full flex-col items-center justify-center gap-0.5 rounded-md', annulee ? 'bg-secondary text-muted-foreground' : 'bg-primary-wash text-primary')}>
      <b className="text-chiffre leading-none font-extrabold lg:text-titre">{formaterDate(quand, 'jourMois').split(' ')[0]}</b>
      <span className="text-sm font-bold uppercase lg:text-xs">{formaterDate(quand, 'jourMois').split(' ').slice(1).join(' ')}</span>
      <span className="text-ui font-semibold lg:text-meta">{formaterDate(quand, 'heure')}</span>
    </span>
  )
}

/**
 * Une session dans une liste : son jour en grand, son état, ses faits ;
 * `action` à droite (« S’inscrire », « Voir les inscrits »…).
 */
export function LigneSession({ s, places, action, enTete }: { s: SessionFormation; places?: string; action?: ReactNode; /** Au-dessus des faits (le titre de la formation dans « Mes formations »). */ enTete?: ReactNode }) {
  const [maintenant] = useState(() => new Date())
  return (
    <article className="flex flex-col gap-3 border-t border-border py-4 first-of-type:border-t-0 sm:flex-row sm:items-start">
      <span aria-hidden className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-primary-wash py-2 text-primary">
        <b className="text-titre-sm leading-none font-extrabold">{formaterDate(s.quand, 'jourMois').split(' ')[0]}</b>
        <span className="text-xs font-bold uppercase">{formaterDate(s.quand, 'jourMois').split(' ').slice(1).join(' ')}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="flex flex-wrap items-center gap-2">
          <BadgeSession etat={etatSession(s, maintenant)} />
          {enTete}
        </span>
        <FaitsSession s={s} places={places} />
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">{action}</div>}
    </article>
  )
}

/** S'inscrire à une session : le récapitulatif, puis le paiement de sa place (simulé). */
export function FenetreInscription({ s, service, ouverte, onFermer, onInscrit }: { s: SessionFormation; service: ServiceConsultant; ouverte: boolean; onFermer: () => void; onInscrit?: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation.inscription' })
  const { account } = useSession()
  return (
    <FenetrePaiement
      titre={t('titre')}
      sousTitre={`${service.titre} · ${dateEtHeure(s.quand)}`}
      montant={s.prix}
      details={<FaitsSession s={s} />}
      accord={t('accord')}
      ouverte={ouverte}
      onFermer={onFermer}
      onPayer={async (moyen, numero) => {
        if (!account) return
        await inscrire(s, service, account, moyen, numero)
        toast.success(t('fait'), { description: t('faitTexte') })
        onInscrit?.()
      }}
    />
  )
}

/**
 * Une session en ligne qu'on rejoint depuis sa page (« Mes formations » ou
 * les sessions du consultant) : l'accueil (micro, caméra), puis l'appel et les
 * échanges, sur la salle commune (simulée, comme la salle de consultation).
 */
export function SalleSession({ s, service, moi, estConsultant, onQuitter }: { s: SessionFormation; service: ServiceConsultant; moi: Compte; estConsultant: boolean; onQuitter: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation.salle' })
  const { t: tc } = useTranslation()
  const consultant = useCollection('experts').find((x) => x.id === s.expertId)
  const inscrits = inscritsDe(s, useCollection('inscriptionsFormation'))
  const [dedans, setDedans] = useState(false)
  const [micro, setMicro] = useState(true)
  const [camera, setCamera] = useState(true)
  if (!consultant) return null
  const reglages = { micro, camera, setMicro, setCamera }
  const lui = estConsultant ? { nom: consultant.nom, photo: consultant.photo || undefined, civilite: consultant.civilite } : { nom: moi.name, photo: moi.avatar || undefined, civilite: moi.civilite }
  const autre = estConsultant ? { nom: t('participants', { count: inscrits.length }), sousTitre: service.titre } : { nom: consultant.nom, photo: consultant.photo || undefined, civilite: consultant.civilite, sousTitre: service.titre }
  if (!dedans) return <AccueilSalle titre={service.titre} sousTitre={estConsultant ? t('avecParticipants', { count: inscrits.length }) : t('avec', { nom: consultant.nom })} moi={lui} reglages={reglages} info={t('quand', { quand: formaterDate(s.quand, 'dateHeure'), relatif: dateRelative(s.quand, { semaine: false }) })} onEntrer={() => setDedans(true)} retour={{ onClick: onQuitter, libelle: t('retour') }} />
  return (
    <AppelSalle
      titre={service.titre}
      quand={t('prevu', { quand: formaterDate(s.quand, 'dateHeure') })}
      autre={autre}
      moi={lui}
      reglages={reglages}
      retour={onQuitter}
      panneau={
        <>
          <TitreCarte niveau={3}>{tc('salle.conversation')}</TitreCarte>
          <Conversation fil={{ sessionId: s.id }} ouvert moi={moi} nomMoi={lui.nom} />
        </>
      }
    />
  )
}
