import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { addMinutes, areIntervalsOverlapping, isSameDay, parseISO, startOfDay } from 'date-fns'
import { useCollection } from '@/data'
import { ChoixCreneau } from '@/shared/blocs/ChoixCreneau'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTexte, Encadre, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, Expert } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { DUREES_FORMATION, DUREES_SEANCE, MINUTES_DUREE_DEMANDE } from '@/shared/utils/consultation'
import { lienAgenda, type ElementAgenda } from '@/modules/consultation/espace-consultant/espaceAgenda'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { accepterDemande, refuserDemande } from '@/shared/utils/rendezVous'
import { commissionDe, creneauxLibres, dateEtHeure, occupe } from '@/shared/utils/reservations'

/** Une ligne de l'agenda : l'heure, le client, le titre, le mode, le statut ; elle ouvre le rendez-vous (ou les sessions d'une formation). */
export function LigneRdv({ r, avecJour = false }: { r: ElementAgenda; avecJour?: boolean }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  return (
    <li className="border-t border-border first:border-t-0">
      <Lien to={lienAgenda(r)} className="flex flex-wrap items-center gap-3 py-3 hover:bg-row-hover sm:flex-nowrap">
        <span className="flex w-[92px] flex-none flex-col">
          <b className="text-base text-foreground">{formaterDate(r.quand, 'heure')}</b>
          <span className="text-xs text-muted-foreground">{avecJour ? formaterDate(r.quand, 'jourMois') : duree(r.duree)}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-sm break-words text-foreground">{r.titre}</b>
          <span className="text-meta text-muted-foreground">
            {r.session ? t('sessionPlaces', { n: r.session.prises, places: r.session.places }) : `${r.clientNom} · ${tc(`consultation.typesClient.${r.clientType}`)}`}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge variant="gray">{tc(`consultation.modesCourts.${r.mode}`)}</Badge>
          {r.session ? <Badge variant="violet">{t('session')}</Badge> : <BadgeRendezVous statut={r.statut} />}
        </span>
      </Lien>
    </li>
  )
}

/**
 * Accepter une demande : le créneau souhaité par le client (encore
 * libre) ou un autre créneau, la durée, le prix, le lieu. Le client est
 * prévenu et paie pour confirmer.
 */
export function FenetreAccepter({ d, moi, ouverte, onFermer }: { d: DemandeConsultation; moi: Expert; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes.accepter' })
  const { t: tc } = useTranslation()
  const { duree: libelleDuree } = useTextesService()
  const service = useCollection('servicesConsultant').find((s) => s.id === d.serviceId)
  const dispo = useCollection('disponibilitesConsultant').find((x) => x.id === moi.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi.id && occupe(r))
  const [maintenant] = useState(() => new Date())
  // La durée du service, sinon la durée estimée par le client.
  const [duree, setDuree] = useState(() => String(service?.duree && service.type !== 'pack' ? service.duree : (MINUTES_DUREE_DEMANDE[d.duree as keyof typeof MINUTES_DUREE_DEMANDE] ?? 60)))
  const minutes = Number(duree)
  const libre = (iso: string) => parseISO(iso) > maintenant && !rendezVous.some((r) => areIntervalsOverlapping({ start: parseISO(iso), end: addMinutes(parseISO(iso), minutes) }, { start: parseISO(r.quand), end: addMinutes(parseISO(r.quand), r.duree) }))
  const souhaites = d.creneaux.filter(libre)
  // Le calendrier de ses disponibilités, avec les créneaux souhaités par le client (le premier encore libre est choisi d'avance).
  const libres = creneauxLibres(dispo, rendezVous, minutes, maintenant)
  const creneaux = [...libres]
  for (const c of souhaites) {
    const jour = creneaux.find((x) => isSameDay(x.jour, parseISO(c)))
    if (!jour) creneaux.push({ jour: startOfDay(parseISO(c)), heures: [parseISO(c)] })
    else if (!jour.heures.some((h) => h.getTime() === parseISO(c).getTime())) jour.heures = [...jour.heures, parseISO(c)].sort((a, b) => a.getTime() - b.getTime())
  }
  creneaux.sort((a, b) => a.jour.getTime() - b.jour.getTime())
  const [choisi, setChoisi] = useState<string[]>(() => (souhaites[0] ? [souhaites[0]] : []))
  // Une formation demandée pour une équipe : le prix d'une place pour chaque participant.
  const [montant, setMontant] = useState(() => (service?.tarif !== undefined && service.tarification !== 'devis' ? String(service.type === 'formation' && d.participants ? service.tarif * d.participants : service.tarif) : ''))

  const [adresse, setAdresse] = useState(() => (d.mode === 'presentiel' ? (service?.adresse ?? moi.adresse ?? '') : ''))
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const creneau = choisi[0]
  const prix = Number(montant.replace(/\s/g, ''))
  const erreurs = {
    creneau: !creneau ? t('erreurs.creneau') : undefined,
    // Une formation gratuite peut se faire gratuitement pour une équipe (0).
    montant: !Number.isInteger(prix) || (prix < 1000 && !(service?.tarif === 0 && prix === 0)) ? t('erreurs.montant') : undefined,
    adresse: d.mode !== 'enLigne' && adresse.trim().length < 5 ? t('erreurs.adresse') : undefined,
  }
  const montrees: Partial<typeof erreurs> = essai ? erreurs : {}
  const durees = [...new Set<number>([...DUREES_SEANCE, ...DUREES_FORMATION])].sort((a, b) => a - b)
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.creneau || erreurs.montant || erreurs.adresse || !creneau) return
    setEnvoi(true)
    try {
      await accepterDemande(d, moi, creneau, minutes, prix, d.mode === 'enLigne' ? undefined : adresse.trim())
      toast.success(t('fait', { client: d.clientNom }))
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
      sousTitre={`${d.clientNom} · ${d.objet}`}
      pleinEcranMobile
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('valider')}
          </Button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-foreground">
          {t('creneau')} <span className="text-destructive">*</span>
        </legend>
        {d.creneaux.length > 0 && (
          <p className="text-meta text-muted-foreground">
            {t('souhaitesClient', { quand: d.creneaux.map((c) => dateEtHeure(c)).join(', ') })}
            {d.creneaux.length > souhaites.length && ` ${t('pris', { count: d.creneaux.length - souhaites.length })}`}
          </p>
        )}
        <ChoixCreneau creneaux={creneaux} valeur={choisi} onChange={setChoisi} invalide={!!montrees.creneau} />
        {montrees.creneau && <p className="text-xs font-semibold text-destructive">{montrees.creneau}</p>}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id="acc-duree" label={t('duree')} requis>
          <ListeDeroulante id="acc-duree" valeur={duree} onChange={setDuree} options={durees.map((m) => ({ value: String(m), label: libelleDuree(m) }))} grand />
        </Champ>
        <Champ id="acc-montant" label={t('montant')} requis aide={montant && !montrees.montant ? t('montantAide', { net: fcfa(prix - commissionDe(prix)) }) : undefined} erreur={montrees.montant}>
          <ChampTexte id="acc-montant" inputMode="numeric" placeholder="35000" value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^\d\s]/g, ''))} aria-invalid={!!montrees.montant || undefined} />
        </Champ>
      </div>
      {d.mode !== 'enLigne' && (
        <Champ id="acc-adresse" label={d.mode === 'presentiel' ? t('adresseCabinet') : t('adresseClient')} requis erreur={montrees.adresse}>
          <ChampTexte id="acc-adresse" maxLength={200} value={adresse} onChange={(e) => setAdresse(e.target.value)} aria-invalid={!!montrees.adresse || undefined} />
        </Champ>
      )}
      <Encadre ton="info">{t('info', { mode: tc(`consultation.modes.${d.mode}`) })}</Encadre>
    </Fenetre>
  )
}

/** Refuser une demande, avec un motif transmis au client. */
export function FenetreRefuser({ d, moi, ouverte, onFermer }: { d: DemandeConsultation; moi: Expert; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes.refuser' })
  const { t: tc } = useTranslation()
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = essai && motif.trim().length < 5 ? t('erreur') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (motif.trim().length < 5) return
    setEnvoi(true)
    try {
      await refuserDemande(d, moi, motif)
      toast(t('fait'))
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
      sousTitre={`${d.clientNom} · ${d.objet}`}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('valider')}
          </Button>
        </>
      }
    >
      <Champ id="ref-motif" label={t('motif')} requis aide={t('aide')} erreur={erreur}>
        <Textarea id="ref-motif" rows={3} maxLength={300} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={!!erreur || undefined} />
      </Champ>
    </Fenetre>
  )
}
