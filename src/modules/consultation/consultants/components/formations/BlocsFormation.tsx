import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays, Clock, MapPin, Plus, Users, Video, Wallet, X } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FenetrePaiement } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { useDatesSession } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { BadgeSession } from '@/shared/blocs/BadgesConsultation'
import { Fait, TitreCarte } from '@/shared/blocs/Fiche'
import { Champ, ChampTelephone } from '@/shared/blocs/Formulaire'
import { Portrait } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { AccueilSalle, AppelSalle, Conversation } from '@/shared/blocs/Salle'
import type { Compte, MoyenPaiement, ParticipantFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { cn } from '@/shared/utils/cn'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { dejaInscrit, etatSession, fermetureDe, inscrire, MOYENS_MOBILE, placesPrises, placesRestantes } from '@/shared/utils/formations'
import { chiffresDuNumero, masquerNumero, numeroValide } from '@/shared/utils/telephone'
import { dateEtHeure } from '@/shared/utils/reservations'

/**
 * Ce qu'on sait d'une session de formation : les dates (du … au …), les horaires, en ligne ou
 * le lieu, les places (restantes, ou les inscrits pour le consultant), le prix
 * d'une place. Un seul bloc pour la page de la formation, « Mes formations »
 * et les sessions du consultant.
 */
export function FaitsSession({ s, places, colonnes = 2 }: { s: SessionFormation; /** Le texte des places (« 12 places restantes », « 18 inscrits sur 30 »). */ places?: string; colonnes?: 2 | 3 }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { date, horaires } = useDatesSession()
  return (
    <div className={colonnes === 3 ? 'grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-3' : 'grid grid-cols-2 gap-2 sm:gap-2.5'}>
      <Fait icone={<CalendarDays />} libelle={t('quand')} valeur={date(s)} />
      <Fait icone={<Clock />} libelle={t('horaires')} valeur={horaires(s)} />
      <Fait icone={s.mode === 'enLigne' ? <Video /> : <MapPin />} libelle={t('lieu')} valeur={<span className="[overflow-wrap:anywhere]">{s.mode === 'enLigne' ? t('enLigne') : s.adresse || t('presentiel')}</span>} />
      <Fait icone={<Wallet />} libelle={t('prixPlace')} valeur={s.prix > 0 ? fcfa(s.prix) : t('gratuit')} />
      {places && <Fait icone={<Users />} libelle={t('places')} valeur={places} />}
    </div>
  )
}

/** La vignette d'une session dans une liste « Mon compte » (à la place d'une photo) : le jour, le mois, l'heure. */
export function VignetteDate({ quand }: { quand: string }) {
  return (
    <span aria-hidden className="flex size-full flex-col items-center justify-center gap-0.5 rounded-md bg-primary-wash text-primary">
      <b className="text-chiffre leading-none font-extrabold lg:text-titre">{formaterDate(quand, 'jourMois').split(' ')[0]}</b>
      <span className="text-sm font-bold uppercase lg:text-xs">{formaterDate(quand, 'jourMois').split(' ').slice(1).join(' ')}</span>
      <span className="text-ui font-semibold lg:text-meta">{formaterDate(quand, 'heure')}</span>
    </span>
  )
}

/**
 * Une session dans une liste : son jour en grand, son état, ses faits ;
 * `action` à droite (« S’inscrire », « Voir les inscrits »…). `compacte` :
 * les faits sur une ligne (« Sessions de formation » du consultant, où la
 * liste peut être longue).
 */
export function LigneSession({ s, places, action, enTete, compacte = false }: { s: SessionFormation; places?: string; action?: ReactNode; /** Au-dessus des faits (le titre de la formation dans « Mes formations »). */ enTete?: ReactNode; compacte?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { ligne } = useDatesSession()
  const [maintenant] = useState(() => new Date())
  const inscriptions = useCollection('inscriptionsFormation')
  const etat = etatSession(s, maintenant)
  const fermeture = etat === 'aVenir' ? fermetureDe(s, inscriptions) : undefined
  return (
    <article className={cn('flex flex-col border-t border-border first-of-type:border-t-0 sm:flex-row sm:items-start', compacte ? 'gap-2.5 py-3' : 'gap-3 py-4')}>
      <span aria-hidden className={cn('flex shrink-0 flex-col items-center rounded-lg bg-primary-wash text-primary', compacte ? 'w-14 py-1.5' : 'w-16 py-2')}>
        <b className={cn('leading-none font-extrabold', compacte ? 'text-xl' : 'text-titre-sm')}>{formaterDate(s.quand, 'jourMois').split(' ')[0]}</b>
        <span className="text-xs font-bold uppercase">{formaterDate(s.quand, 'jourMois').split(' ').slice(1).join(' ')}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="flex flex-wrap items-center gap-2">
          {!(compacte && etat === 'aVenir') && <BadgeSession etat={etat} />}
          {fermeture && <Badge variant={fermeture === 'complet' ? 'amber' : 'gray'}>{t(fermeture === 'complet' ? 'complet' : 'fermee')}</Badge>}
          {enTete}
        </span>
        {compacte ? (
          <p className="text-meta [overflow-wrap:anywhere] text-muted-foreground">
            {[ligne(s), s.mode === 'enLigne' ? t('enLigne') : s.adresse || t('presentiel'), s.prix > 0 ? fcfa(s.prix) : t('gratuit'), places].filter(Boolean).join(' · ')}
          </p>
        ) : (
          <FaitsSession s={s} places={places} />
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">{action}</div>}
    </article>
  )
}

/**
 * S'inscrire à une session : le récapitulatif, puis **les participants**, des
 * personnes inscrites sur YIBOLO retrouvées par leur numéro (une personne
 * s'y trouve d'emblée ; une école ou une entreprise ajoute son équipe) : une
 * place par participant, chacun retrouve la session dans « Mes formations ».
 * Puis le paiement par Mobile Money (simulé ; rien pour une session gratuite).
 */
export function FenetreInscription({ s, service, ouverte, onFermer, onInscrit }: { s: SessionFormation; service: ServiceConsultant; ouverte: boolean; onFermer: () => void; onInscrit?: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation.inscription' })
  const { t: tf } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { account } = useSession()
  const inscriptions = useCollection('inscriptionsFormation')
  const comptes = useCollection('comptes')
  const restantes = placesRestantes(s, inscriptions)
  // Une personne vient elle-même (elle peut se retirer de la liste pour n'inscrire que d'autres personnes) ; depuis un espace consultant, la personne qui le possède.
  const moiParticipant = account?.role === 'utilisateur' ? account.id : account?.role === 'consultant' ? account.proprietaireId : undefined
  const [participants, setParticipants] = useState<ParticipantFormation[]>(() => (account && moiParticipant && !dejaInscrit(s, inscriptions, moiParticipant) ? [{ compteId: moiParticipant, nom: account.name }] : []))
  const [numero, setNumero] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const gratuite = s.prix === 0
  const nombre = participants.length
  const ajouter = () => {
    if (!numeroValide(numero)) return setErreur(t('erreurs.numero'))
    const personne = comptes.find((c) => c.role === 'utilisateur' && chiffresDuNumero(c.telephone) === chiffresDuNumero(numero))
    if (!personne) return setErreur(t('erreurs.pasInscrit'))
    if (participants.some((p) => p.compteId === personne.id)) return setErreur(t('erreurs.dejaListe', { nom: personne.name }))
    if (dejaInscrit(s, inscriptions, personne.id)) return setErreur(t('erreurs.dejaInscrit', { nom: personne.name }))
    if (nombre >= restantes) return setErreur(t('erreurs.plusDePlace'))
    setParticipants([...participants, { compteId: personne.id, nom: personne.name }])
    setNumero('')
    setErreur('')
  }
  const valider = async (paiement?: { moyen: MoyenPaiement; numero: string }) => {
    if (!account || nombre === 0) return
    try {
      await inscrire(s, service, account, participants, paiement)
    } catch (e) {
      // Les places ont été prises entre-temps, les inscriptions fermées, ou un participant s'est inscrit entre-temps.
      if (e instanceof Error && (e.message === 'places' || e.message === 'deja')) return void toast.error(t(e.message === 'places' ? 'plusAssez' : 'erreurs.dejaInscritCourt'))
      throw e
    }
    toast.success(t(nombre > 1 ? 'faitEquipe' : 'fait', { count: nombre }), { description: t('faitTexte') })
    onInscrit?.()
  }
  const choix = (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 flex w-full items-baseline justify-between gap-2 text-sm font-bold text-foreground">
          <span>{t('participants', { count: nombre })}</span>
          <span className="flex flex-wrap items-baseline justify-end gap-x-1.5 text-right">
            {!gratuite && nombre > 1 && <span className="text-meta font-semibold text-muted-foreground">{t('calcul', { n: nombre, prix: fcfa(s.prix) })}</span>}
            <b className="text-base">{gratuite ? tf('gratuit') : fcfa(s.prix * nombre)}</b>
          </span>
        </legend>
        {nombre === 0 ? (
          <p className="rounded-md bg-background px-3 py-2.5 text-sm text-muted-foreground">{t('aucunParticipant')}</p>
        ) : (
          <ul aria-label={t('listeParticipants')} className="flex max-h-[264px] flex-col overflow-y-auto rounded-md border border-border">
            {participants.map((p) => {
              const c = comptes.find((x) => x.id === p.compteId)
              return (
                <li key={p.compteId} className="flex items-center gap-2.5 border-t border-border px-3 py-2 first:border-t-0">
                  <Portrait src={c?.avatar || undefined} civilite={c?.civilite} taille="petite" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="text-sm break-words text-foreground">{p.compteId === account?.id ? t('moi', { nom: p.nom }) : p.nom}</b>
                    {c?.telephone && <span className="text-meta text-muted-foreground">{masquerNumero(c.telephone)}</span>}
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t('retirer', { nom: p.nom })} onClick={() => setParticipants(participants.filter((x) => x.compteId !== p.compteId))}>
                    <X aria-hidden />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <Champ id="ins-numero" label={t('ajouter')} aide={t('ajouterAide', { prix: gratuite ? tf('gratuit') : fcfa(s.prix), max: restantes })} erreur={erreur}>
          <span className="flex items-start gap-2">
            <span className="min-w-0 flex-1">
              <ChampTelephone
                id="ins-numero"
                taille="md"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    ajouter()
                  }
                }}
                aria-invalid={!!erreur || undefined}
              />
            </span>
            <Button type="button" variant="secondary" disabled={nombre >= restantes} onClick={ajouter}>
              <Plus aria-hidden /> {t('ajouterBouton')}
            </Button>
          </span>
        </Champ>
      </fieldset>
    </div>
  )
  // Une session gratuite : on confirme ses participants, sans paiement.
  if (gratuite)
    return (
      <Fenetre
        ouverte={ouverte}
        onFermer={onFermer}
        titre={t('titre', { count: Math.max(1, nombre) })}
        sousTitre={`${service.titre} · ${dateEtHeure(s.quand)}`}
        pleinEcranMobile
        pied={
          <>
            <Button variant="outline" onClick={onFermer}>
              {t('annuler')}
            </Button>
            <Button
              loading={envoi}
              disabled={nombre === 0}
              onClick={async () => {
                setEnvoi(true)
                try {
                  await valider()
                  onFermer()
                } finally {
                  setEnvoi(false)
                }
              }}
            >
              {t('confirmer', { count: nombre })}
            </Button>
          </>
        }
      >
        {choix}
      </Fenetre>
    )
  return (
    <FenetrePaiement
      titre={t('titre', { count: Math.max(1, nombre) })}
      sousTitre={`${service.titre} · ${dateEtHeure(s.quand)}`}
      montant={s.prix * nombre}
      details={choix}
      accord={t('accord', { count: Math.max(1, nombre) })}
      moyens={MOYENS_MOBILE}
      desactive={nombre === 0}
      ouverte={ouverte}
      onFermer={onFermer}
      onPayer={(moyen, numero) => valider({ moyen, numero })}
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
  const inscrits = placesPrises(s, useCollection('inscriptionsFormation'))
  const [dedans, setDedans] = useState(false)
  const [micro, setMicro] = useState(true)
  const [camera, setCamera] = useState(true)
  if (!consultant) return null
  const reglages = { micro, camera, setMicro, setCamera }
  const lui = estConsultant ? { nom: consultant.nom, photo: consultant.photo || undefined, civilite: consultant.civilite } : { nom: moi.name, photo: moi.avatar || undefined, civilite: moi.civilite }
  const autre = estConsultant ? { nom: t('participants', { count: inscrits }), sousTitre: service.titre } : { nom: consultant.nom, photo: consultant.photo || undefined, civilite: consultant.civilite, sousTitre: service.titre }
  if (!dedans) return <AccueilSalle titre={service.titre} sousTitre={estConsultant ? t('avecParticipants', { count: inscrits }) : t('avec', { nom: consultant.nom })} moi={lui} reglages={reglages} info={t('quand', { quand: formaterDate(s.quand, 'dateHeure'), relatif: dateRelative(s.quand, { semaine: false }) })} onEntrer={() => setDedans(true)} retour={{ onClick: onQuitter, libelle: t('retour') }} />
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
