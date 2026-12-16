import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { addMinutes, areIntervalsOverlapping, isSameDay, parseISO, startOfDay } from 'date-fns'
import { ArrowLeft, Briefcase, CalendarClock, MapPin, Target, UsersRound, Video } from 'lucide-react'
import { useCollection } from '@/data'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { BandeauVerification } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ChoixCreneau } from '@/shared/blocs/ChoixCreneau'
import { MessagePage } from '@/shared/blocs/Etats'
import { Champ, ChampTexte, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, Expert, ModeIntervention, TypeRendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { allerALErreur } from '@/shared/utils/erreurs'
import { DUREES_FORMATION, DUREES_SEANCE, MINUTES_DUREE_DEMANDE } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { accepterDemande } from '@/shared/utils/rendezVous'
import { commissionDe, creneauxLibres, dateEtHeure, occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/** Les genres de rendez-vous de l'image du client : une consultation (payée), une réunion d'échange ou de cadrage de mission (gratuites). */
const TYPES: { id: TypeRendezVous; icone: typeof Briefcase }[] = [
  { id: 'consultation', icone: Briefcase },
  { id: 'echange', icone: UsersRound },
  { id: 'cadrage', icone: Target },
]
type ModeRdv = Extract<ModeIntervention, 'enLigne' | 'presentiel'>

/**
 * « Proposer un rendez-vous » en réponse à une demande (image du client, demande du 2026-12-16 :
 * « je ne vois pas message, en ligne ou en présentiel, consultation, échange, cadrage de la
 * mission ») : en tête, la demande ; 1. les détails (objet, type, modalité, durée, prix pour une
 * consultation, message au client) ; 2. le jour et le créneau dans le calendrier de ses
 * disponibilités (le créneau souhaité par le client choisi d'avance) ; à droite, l'aperçu de
 * l'invitation. Une consultation se paie pour être confirmée ; une réunion d'échange ou de
 * cadrage est gratuite et confirmée tout de suite. Le client est prévenu.
 */
export function ProposerRendezVous() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const d = useCollection('demandesConsultation').find((x) => x.id === id && x.expertId === moi?.id)
  if (!moi || !d) return <MessagePage type="404" />
  if (d.statut !== 'envoyee') return <MessagePage type="404" />
  return <Formulaire d={d} moi={moi} />
}

function Formulaire({ d, moi }: { d: DemandeConsultation; moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'proposerRdv' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const { duree: libelleDuree } = useTextesService()
  const service = useCollection('servicesConsultant').find((s) => s.id === d.serviceId)
  const dispo = useCollection('disponibilitesConsultant').find((x) => x.id === moi.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi.id && occupe(r))
  const [maintenant] = useState(() => new Date())

  const [objet, setObjet] = useState(d.objet)
  const [type, setType] = useState<TypeRendezVous>('consultation')
  const [mode, setMode] = useState<ModeRdv>(d.mode === 'enLigne' ? 'enLigne' : 'presentiel')
  const [adresse, setAdresse] = useState(() => (d.mode === 'enLigne' ? (service?.adresse ?? moi.adresse ?? '') : d.mode === 'presentiel' ? (service?.adresse ?? moi.adresse ?? '') : ''))
  const [duree, setDuree] = useState(() => String(service?.duree && service.type !== 'pack' ? service.duree : (MINUTES_DUREE_DEMANDE[d.duree as keyof typeof MINUTES_DUREE_DEMANDE] ?? 60)))
  const [montant, setMontant] = useState(() => (service?.tarif !== undefined && service.tarification !== 'devis' ? String(service.type === 'formation' && d.participants ? service.tarif * d.participants : service.tarif) : ''))
  const [message, setMessage] = useState(() => t('messageDefaut', { client: d.clientNom }))
  const minutes = Number(duree)

  // Le calendrier de ses disponibilités, avec les créneaux souhaités par le client encore libres (le premier choisi d'avance).
  const libre = (iso: string) => parseISO(iso) > maintenant && !rendezVous.some((r) => areIntervalsOverlapping({ start: parseISO(iso), end: addMinutes(parseISO(iso), minutes) }, { start: parseISO(r.quand), end: addMinutes(parseISO(r.quand), r.duree) }))
  const souhaites = d.creneaux.filter(libre)
  const creneaux = creneauxLibres(dispo, rendezVous, minutes, maintenant)
  for (const c of souhaites) {
    const jour = creneaux.find((x) => isSameDay(x.jour, parseISO(c)))
    if (!jour) creneaux.push({ jour: startOfDay(parseISO(c)), heures: [parseISO(c)] })
    else if (!jour.heures.some((h) => h.getTime() === parseISO(c).getTime())) jour.heures = [...jour.heures, parseISO(c)].sort((a, b) => a.getTime() - b.getTime())
  }
  creneaux.sort((a, b) => a.jour.getTime() - b.jour.getTime())
  const [choisi, setChoisi] = useState<string[]>(() => (souhaites[0] ? [souhaites[0]] : []))
  const creneau = choisi[0]

  // Une consultation se paie ; une réunion d'échange ou de cadrage est gratuite.
  const payant = type === 'consultation'
  const prix = payant ? Number(montant.replace(/\s/g, '')) : 0
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreurs = {
    objet: objet.trim().length < 3 ? t('erreurs.objet') : undefined,
    creneau: !creneau ? t('erreurs.creneau') : undefined,
    montant: payant && (!Number.isInteger(prix) || (prix < 1000 && !(service?.tarif === 0 && prix === 0))) ? t('erreurs.montant') : undefined,
    adresse: mode === 'presentiel' && adresse.trim().length < 5 ? t('erreurs.adresse') : undefined,
  }
  const montrees: Partial<typeof erreurs> = essai ? erreurs : {}
  const durees = [...new Set<number>([...DUREES_SEANCE, ...DUREES_FORMATION])].sort((a, b) => a - b)
  const retour = ROUTES.espaceConsultant.demande(d.id)

  const envoyer = async () => {
    setEssai(true)
    if (Object.values(erreurs).some(Boolean) || !creneau) {
      allerALErreur()
      return
    }
    setEnvoi(true)
    try {
      await accepterDemande(d, moi, creneau, minutes, prix, mode === 'presentiel' ? adresse.trim() : undefined, { titre: objet, type, mode, message })
      toast.success(payant ? t('envoye', { client: d.clientNom }) : t('envoyeGratuit', { client: d.clientNom }))
      void navigate({ href: retour, ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }

  const debut = creneau ? parseISO(creneau) : undefined
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <Button asChild variant="link-muted" className="self-start px-0">
        <Lien to={retour}>
          <ArrowLeft aria-hidden />
          {t('retour')}
        </Lien>
      </Button>
      <CartePro titre={t('titre')} description={t('sousTitre')}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3">
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-base break-words text-foreground">{d.objet}</b>
            <span className="text-meta text-muted-foreground">{[d.clientNom, tc(`consultation.typesClient.${d.clientType}`), tc(`consultation.modesCourts.${d.mode}`)].join(' · ')}</span>
          </span>
          {d.budget && (
            <span className="flex flex-col text-right">
              <span className="text-xs text-muted-foreground">{t('budget')}</span>
              <b className="text-sm text-foreground">{tc(`consultation.budgets.${d.budget as 'moins50'}`)}</b>
            </span>
          )}
        </div>
      </CartePro>
      <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-2">
          <CartePro titre={t('details')}>
            <Champ id="rdv-objet" label={t('objet')} requis erreur={montrees.objet}>
              <ChampTexte id="rdv-objet" maxLength={120} value={objet} onChange={(e) => setObjet(e.target.value)} aria-invalid={!!montrees.objet || undefined} />
            </Champ>
            <Champ id="rdv-type" label={t('type')} requis>
              <RadioGroup id="rdv-type" value={type} onValueChange={(v) => setType(v as TypeRendezVous)} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {TYPES.map(({ id, icone: Icone }) => (
                  <RadioGroupOption key={id} value={id} className="h-auto flex-col gap-1 py-3 text-sm">
                    <Icone className="size-5 text-primary" aria-hidden />
                    <b>{tc(`consultation.typesRdv.${id}`)}</b>
                    <span className="text-xs font-normal text-muted-foreground">{t(`typesAide.${id}`)}</span>
                  </RadioGroupOption>
                ))}
              </RadioGroup>
            </Champ>
            <Champ id="rdv-mode" label={t('modalite')} requis>
              <RadioGroup id="rdv-mode" value={mode} onValueChange={(v) => setMode(v as ModeRdv)} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <RadioGroupOption value="enLigne" className="h-auto py-3 text-sm">
                  <Video className="size-4 text-primary" aria-hidden /> {t('enLigne')}
                </RadioGroupOption>
                <RadioGroupOption value="presentiel" className="h-auto py-3 text-sm">
                  <MapPin className="size-4 text-primary" aria-hidden /> {t('presentiel')}
                </RadioGroupOption>
              </RadioGroup>
            </Champ>
            {mode === 'presentiel' && (
              <Champ id="rdv-adresse" label={t('lieu')} requis erreur={montrees.adresse}>
                <ChampTexte id="rdv-adresse" maxLength={200} placeholder={t('lieuExemple')} value={adresse} onChange={(e) => setAdresse(e.target.value)} aria-invalid={!!montrees.adresse || undefined} />
              </Champ>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ id="rdv-duree" label={t('duree')} requis>
                <ListeDeroulante id="rdv-duree" valeur={duree} onChange={setDuree} options={durees.map((m) => ({ value: String(m), label: libelleDuree(m) }))} grand />
              </Champ>
              {payant ? (
                <Champ id="rdv-montant" label={t('montant')} requis aide={montant && !montrees.montant ? t('montantAide', { net: fcfa(prix - commissionDe(prix)) }) : undefined} erreur={montrees.montant}>
                  <ChampTexte id="rdv-montant" inputMode="numeric" placeholder="35000" value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^\d\s]/g, ''))} aria-invalid={!!montrees.montant || undefined} />
                </Champ>
              ) : (
                <Encadre ton="info" className="self-end">{t('gratuit')}</Encadre>
              )}
            </div>
            <Champ id="rdv-message" label={t('message')} facultatif aide={`${message.length} / 500`}>
              <Textarea id="rdv-message" rows={4} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
            </Champ>
          </CartePro>
          <CartePro titre={t('creneauTitre')}>
            {d.creneaux.length > 0 && <p className="text-meta text-muted-foreground">{t('souhaites', { quand: d.creneaux.map((c) => dateEtHeure(c)).join(', ') })}</p>}
            <ChoixCreneau creneaux={creneaux} valeur={choisi} onChange={setChoisi} invalide={!!montrees.creneau} />
            {montrees.creneau && <p className="text-xs font-semibold text-destructive">{montrees.creneau}</p>}
          </CartePro>
        </div>
        <aside aria-label={t('apercu')} className="flex flex-col gap-2 lg:sticky lg:top-24">
          <CartePro titre={t('apercu')}>
            <div className="flex gap-3">
              <span aria-hidden className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-primary-wash py-2 text-primary">
                {debut ? (
                  <>
                    <span className="text-xs font-bold uppercase">{formaterDate(debut, 'jourSemaine').slice(0, 3)}</span>
                    <b className="text-titre-sm leading-none font-extrabold">{formaterDate(debut, 'jourMois').split(' ')[0]}</b>
                    <span className="text-xs font-bold">{formaterDate(debut, 'jourMois').split(' ').slice(1).join(' ')}</span>
                  </>
                ) : (
                  <CalendarClock className="my-2 size-6" />
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-1 text-sm">
                <b className="text-foreground">{debut ? `${formaterDate(debut, 'heure')} – ${formaterDate(addMinutes(debut, minutes), 'heure')} (${libelleDuree(minutes)})` : t('aucunCreneau')}</b>
                <span className="text-foreground-soft">
                  {tc(`consultation.typesRdv.${type}`)} · {mode === 'enLigne' ? t('enLigneCourt') : adresse || t('presentielCourt')}
                </span>
                <span className="break-words text-foreground-soft">{objet}</span>
                <b className="text-foreground">{payant ? (prix ? fcfa(prix) : '—') : t('gratuitCourt')}</b>
              </span>
            </div>
            {message.trim() && <p className="rounded-md bg-background px-3 py-2 text-meta whitespace-pre-line text-foreground-soft [overflow-wrap:anywhere]">{message}</p>}
            <p className="text-xs text-muted-foreground">{payant ? t('apercuPayant', { client: d.clientNom }) : t('apercuGratuit', { client: d.clientNom })}</p>
          </CartePro>
        </aside>
      </div>
      <PiedFormulaire modifie>
        <Button asChild variant="secondary">
          <Lien to={retour}>{t('annuler')}</Lien>
        </Button>
        <Button loading={envoi} onClick={() => void envoyer()}>
          {t('envoyer')}
        </Button>
      </PiedFormulaire>
    </div>
  )
}
