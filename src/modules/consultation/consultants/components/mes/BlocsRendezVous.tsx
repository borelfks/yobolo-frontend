import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays, Clock, CreditCard, Hash, MapPin, MessageSquare, Tag, Video, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ChampsPaiement } from '@/modules/consultation/consultants/components/ChampsPaiement'
import { ChoixCreneau } from '@/shared/blocs/ChoixCreneau'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { erreursPaiement, numeroDuPaiement, SAISIE_VIDE, type SaisiePaiement } from '@/modules/consultation/consultants/paiementClient'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Fait } from '@/shared/blocs/Fiche'
import { CaseACocher, Champ, Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { MoyenPaiement, PaiementConsultation, RendezVous } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { allerALErreur } from '@/shared/utils/erreurs'
import { fcfa } from '@/shared/utils/format'
import { annuler, payer, reporter } from '@/shared/utils/rendezVous'
import { annulationGratuite, creneauxLibres, dateEtHeure } from '@/shared/utils/reservations'

/**
 * Ce qu'on sait d'un rendez-vous, vu par le client ou par le consultant :
 * date, durée, mode, lieu, montant, paiement, référence. Un seul bloc pour
 * « Mes consultations » et l'agenda du consultant.
 */
export function FaitsRendezVous({ r, paiement }: { r: RendezVous; paiement?: PaiementConsultation }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'rdv' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {r.type && <Fait icone={<Tag />} libelle={t('type')} valeur={tc(`consultation.typesRdv.${r.type}`)} />}
      <Fait icone={<CalendarDays />} libelle={t('quand')} valeur={dateEtHeure(r.quand)} />
      <Fait icone={<Clock />} libelle={t('duree')} valeur={duree(r.duree)} />
      <Fait icone={r.mode === 'enLigne' ? <Video /> : <MapPin />} libelle={t('mode')} valeur={tc(`consultation.modes.${r.mode}`)} />
      {r.adresse && <Fait icone={<MapPin />} libelle={t('lieu')} valeur={<span className="[overflow-wrap:anywhere]">{r.adresse}</span>} />}
      <Fait icone={<Wallet />} libelle={t('montant')} valeur={r.montant > 0 ? fcfa(r.montant) : t('gratuit')} />
      {paiement && (
        <Fait
          icone={<CreditCard />}
          libelle={t('paiement')}
          valeur={paiement.statut === 'rembourse' ? t('rembourse', { quand: formaterDate(paiement.rembourseLe ?? paiement.le, 'abregee') }) : t('paye', { moyen: tc(`consultation.moyens.${paiement.moyen}`), compte: paiement.compte })}
        />
      )}
      <Fait icone={<Hash />} libelle={t('reference')} valeur={r.reference} />
      {r.invitation && <Fait icone={<MessageSquare />} libelle={t('invitation')} valeur={<span className="whitespace-pre-line [overflow-wrap:anywhere]">{r.invitation}</span>} className="sm:col-span-2" />}
    </div>
  )
}

/**
 * La fenêtre d'un paiement simulé (un rendez-vous, une étape de mission, l'acompte
 * d'un devis) : le moyen, le numéro ou la carte ; `details` au-dessus (montant,
 * étapes) ; `accord` : une case à cocher obligatoire (« J’accepte la proposition… »).
 */
export function FenetrePaiement({ titre, sousTitre, montant, details, accord, libelleBouton, moyens, desactive = false, ouverte, onFermer, onPayer }: { titre: string; sousTitre?: string; montant: number; details?: ReactNode; accord?: string; libelleBouton?: string; /** Les moyens proposés (sinon tous). */ moyens?: readonly MoyenPaiement[]; /** Rien à payer tant que la saisie au-dessus n'est pas complète (aucun participant). */ desactive?: boolean; ouverte: boolean; onFermer: () => void; onPayer: (moyen: MoyenPaiement, numero: string) => Promise<void> }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'rdv.payer' })
  const { t: tr } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const [saisie, setSaisie] = useState<SaisiePaiement>(SAISIE_VIDE)
  const [coche, setCoche] = useState(false)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [maintenant] = useState(() => new Date())
  const erreurs = erreursPaiement(saisie, maintenant)
  const montrees = essai ? Object.fromEntries(Object.entries(erreurs).map(([k, v]) => [k, tr(`paiement.erreurs.${v}`)])) : {}
  const envoyer = async () => {
    setEssai(true)
    if (Object.keys(erreurs).length > 0 || (accord && !coche)) return allerALErreur()
    setEnvoi(true)
    try {
      await onPayer(saisie.moyen, numeroDuPaiement(saisie))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={titre}
      sousTitre={sousTitre}
      pleinEcranMobile
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} disabled={desactive} onClick={() => void envoyer()}>
            {libelleBouton ?? t('payer', { montant: fcfa(montant) })}
          </Button>
        </>
      }
    >
      {details}
      <ChampsPaiement valeur={saisie} onChange={setSaisie} erreurs={montrees} moyens={moyens} />
      {accord && <CaseACocher label={accord} checked={coche} onCheckedChange={(v) => setCoche(v === true)} erreur={essai && !coche ? t('accord') : ''} />}
    </Fenetre>
  )
}

/** Payer un rendez-vous accepté par le consultant (« À payer ») : le moyen, puis le paiement simulé. */
export function FenetrePayer({ r, ouverte, onFermer }: { r: RendezVous; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'rdv.payer' })
  const { account } = useSession()
  return (
    <FenetrePaiement
      titre={t('titre')}
      sousTitre={`${r.titre} · ${dateEtHeure(r.quand)}`}
      montant={r.montant}
      ouverte={ouverte}
      onFermer={onFermer}
      onPayer={async (moyen, numero) => {
        if (!account) return
        await payer(r, moyen, numero, account)
        toast.success(t('fait'))
      }}
    />
  )
}

/** Reporter un rendez-vous (le client) : un autre créneau libre du consultant, de la même durée. */
export function FenetreReporter({ r, ouverte, onFermer }: { r: RendezVous; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'rdv.reporter' })
  const { t: tc } = useTranslation()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === r.expertId)
  const autres = useCollection('rendezVous').filter((x) => x.expertId === r.expertId && x.id !== r.id)
  const [maintenant] = useState(() => new Date())
  const [choix, setChoix] = useState<string[]>([])
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const libres = creneauxLibres(dispo, autres, r.duree, maintenant)
  const envoyer = async () => {
    setEssai(true)
    if (!choix[0]) return
    setEnvoi(true)
    try {
      await reporter(r, choix[0])
      toast.success(t('fait', { quand: dateEtHeure(choix[0]) }))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('actuel', { quand: dateEtHeure(r.quand) })}
      pleinEcranMobile
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} disabled={libres.length === 0} onClick={() => void envoyer()}>
            {t('valider')}
          </Button>
        </>
      }
    >
      <ChoixCreneau creneaux={libres} valeur={choix} onChange={setChoix} invalide={essai && !choix[0]} />
      {essai && !choix[0] && libres.length > 0 && <p className="text-xs font-semibold text-destructive">{t('erreur')}</p>}
    </Fenetre>
  )
}

/**
 * Annuler un rendez-vous. Le client : remboursé s'il annule assez tôt
 * (annulation gratuite du consultant), sinon non ; motif facultatif. Le
 * consultant : le client est toujours remboursé ; motif obligatoire.
 */
export function FenetreAnnuler({ r, par, ouverte, onFermer }: { r: RendezVous; par: 'client' | 'consultant'; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'rdv.annuler' })
  const { t: tc } = useTranslation()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === r.expertId)
  const [maintenant] = useState(() => new Date())
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const heures = dispo?.annulation ?? 24
  const rembourse = par === 'consultant' || annulationGratuite(r, heures, maintenant)
  const erreur = essai && par === 'consultant' && motif.trim().length < 5 ? t('erreurMotif') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (par === 'consultant' && motif.trim().length < 5) return
    setEnvoi(true)
    try {
      await annuler(r, par, rembourse, motif)
      toast(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const info = !r.paiementId ? t('sansPaiement') : par === 'consultant' ? t('rembourseClient', { montant: fcfa(r.montant) }) : rembourse ? t('rembourse', { montant: fcfa(r.montant), n: heures }) : t('nonRembourse', { n: heures })
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={`${r.titre} · ${dateEtHeure(r.quand)}`}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('garder')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('confirmer')}
          </Button>
        </>
      }
    >
      <Encadre ton={rembourse || !r.paiementId ? 'info' : 'attention'}>{info}</Encadre>
      <Champ id="annuler-motif" label={par === 'consultant' ? t('motifConsultant') : t('motif')} requis={par === 'consultant'} facultatif={par === 'client'} erreur={erreur}>
        <Textarea id="annuler-motif" rows={3} maxLength={300} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={!!erreur || undefined} />
      </Champ>
    </Fenetre>
  )
}
