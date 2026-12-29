import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck, FileText, X } from 'lucide-react'
import { useCollection } from '@/data'
import { useConsultantPublic, useDomainesExpertise } from '@/data/hooks'
import { ChoixCreneau } from '@/shared/blocs/ChoixCreneau'
import { RecapDemande } from '@/modules/consultation/consultants/components/RecapDemande'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte } from '@/shared/blocs/Fiche'
import { BarreEtapes, CaseACocher, Champ, ChampTexte, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, ModeIntervention, ObjectifDemande, PrestationDemande, ResultatDemande } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { DUREES_DEMANDE, DUREES_RENDEZ_VOUS, dureeDemandeDe, MODES_INTERVENTION, OBJECTIFS_DEMANDE, PRESTATIONS_DEMANDE, RESULTATS_DEMANDE } from '@/shared/utils/consultation'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { allerALErreur } from '@/shared/utils/erreurs'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { demander, mesConsultationsDe } from '@/shared/utils/rendezVous'
import { BUDGETS_DEMANDE, creneauxLibres } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

const ETAPES = ['besoin', 'modalites', 'documents', 'confirmation'] as const
const AUCUN = 'aucun'
type Duree = (typeof DUREES_DEMANDE)[number]

/**
 * « Demander une consultation » (images du client) : un besoin plus large qu'un
 * service, ou un service sur devis, en 4 étapes. Besoin (domaine, type de prestation,
 * service, objet, besoin, objectif principal, résultats attendus) · Modalités (mode,
 * durée estimée, budget ; une consultation courte se fixe sur **un créneau** du calendrier
 * des disponibilités de l'expert, une mission de plusieurs jours sur une **période souhaitée**)
 * · Documents · Confirmation. Rien n'est payé : le consultant accepte le créneau (ou en
 * propose un autre ; le client paie alors pour confirmer), propose une mission, ou refuse.
 */
export function Demander() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Demande />
      </ChargementDonnees>
    </div>
  )
}

function Demande() {
  const { t } = useTranslation('consultation', { keyPrefix: 'demander' })
  const { t: tr } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const [params] = useParametresRecherche()
  const client = useClient(id)
  const c = useConsultantPublic(id)
  const domainesExpertise = useDomainesExpertise()
  const motsDomaine = useMotsClesDomaines()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === id)
  const navigate = useNavigate()
  const [maintenant] = useState(() => new Date())
  const depart = c?.services.find((s) => s.id === params.get('service'))
  // Un créneau choisi dans « Disponibilités » de la page publique arrive déjà coché.
  const creneauDepart = params.get('creneau')
  const [etape, setEtape] = useState(0)
  const [serviceId, setServiceId] = useState(depart?.id ?? AUCUN)
  const [domaine, setDomaine] = useState(() => depart?.domaine ?? (c?.domaines.length === 1 ? c.domaines[0]! : ''))
  const [prestation, setPrestation] = useState<string>(depart?.type === 'formation' ? 'formation' : (depart?.prestation ?? ''))
  const [objet, setObjet] = useState(depart?.titre ?? '')
  // Une formation pour son équipe : combien de participants.
  const [participants, setParticipants] = useState('')
  const [besoin, setBesoin] = useState('')
  const [objectif, setObjectif] = useState('')
  const [resultats, setResultats] = useState<ResultatDemande[]>([])
  const [mode, setMode] = useState<ModeIntervention | ''>('')
  // Un créneau de la page publique : un rendez-vous d'une heure, sauf si le service dit autre chose.
  const [duree, setDuree] = useState<string>(() => dureeDemandeDe(depart) || (params.get('creneau') ? 'h1' : ''))
  const [budget, setBudget] = useState('')
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
  const [creneaux, setCreneaux] = useState<string[]>(() => (creneauDepart ? [creneauDepart] : []))
  const [pieces, setPieces] = useState<File[]>([])
  const [accepte, setAccepte] = useState(false)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [envoyee, setEnvoyee] = useState<DemandeConsultation | null>(null)

  if (!c || !client) return <MessagePage type="404" />
  if (client.soiMeme)
    return (
      <Carte className="gap-3 p-5">
        <p className="text-sm text-muted-foreground">{t('soiMeme')}</p>
        <Button asChild variant="secondary" className="self-start">
          <Lien to={ROUTES.consultant(c.id)}>{t('retourPage')}</Lien>
        </Button>
      </Carte>
    )
  const modes = c.modes?.length ? MODES_INTERVENTION.filter((m) => c.modes!.includes(m)) : MODES_INTERVENTION.filter((m) => c.services.some((s) => s.modes.includes(m)))
  const domaines = c.domaines.flatMap((d) => domainesExpertise.find((x) => x.id === d) ?? [])
  const service = c.services.find((s) => s.id === serviceId)
  const aujourdhui = jourISO(maintenant)
  const periodeValide = !!du && !!au && du >= aujourdhui && au >= du
  // Une consultation courte : un créneau du calendrier ; une mission de plusieurs jours : une période.
  const rendezVousCourt = !!duree && DUREES_RENDEZ_VOUS.includes(duree)
  const mission = !!duree && !rendezVousCourt
  const libres = creneauxLibres(dispo, rendezVous, 60, maintenant)
  const formation = prestation === 'formation'
  const maxParticipants = service?.type === 'formation' && service.participants ? service.participants : 500
  const nbParticipants = Number(participants)
  const fautes: Record<string, boolean>[] = [
    { domaine: !domaine, prestation: !prestation, objet: objet.trim().length < 5, besoin: besoin.trim().length < 30, objectif: !objectif, participants: formation && (!Number.isInteger(nbParticipants) || nbParticipants < 1 || nbParticipants > maxParticipants) },
    { mode: !mode, duree: !duree, periode: mission && !periodeValide, creneaux: rendezVousCourt && creneaux.length === 0 && libres.length > 0 },
    {},
    { conditions: !accepte },
  ]
  const erreur = (k: string) => (essai && fautes[etape]![k] ? t(`erreurs.${k}` as 'erreurs.objet') : undefined)

  const ajouterPiece = (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    if (pieces.length < 5) setPieces([...pieces, f])
  }
  const choisirService = (v: string) => {
    setServiceId(v)
    const s = c.services.find((x) => x.id === v)
    if (!s) return
    if (!objet) setObjet(s.titre)
    if (!domaine && s.domaine) setDomaine(s.domaine)
    if (!prestation) setPrestation(s.type === 'formation' ? 'formation' : (s.prestation ?? ''))
    if (!duree) setDuree(dureeDemandeDe(s))
  }
  const basculer = <T,>(liste: T[], v: T, oui: boolean) => (oui ? [...liste, v] : liste.filter((x) => x !== v))
  const suivant = async () => {
    setEssai(true)
    // Un oubli : le message sous le champ, et la page descend jusqu'à lui.
    if (Object.values(fautes[etape]!).some(Boolean)) return allerALErreur()
    setEssai(false)
    if (etape < 3) return setEtape(etape + 1)
    setEnvoi(true)
    try {
      const joints = await Promise.all(pieces.map(async (f) => ({ nom: f.name, fichierId: (await joindreFichier(f)).id })))
      const d = await demander({
        clientCompteId: client.compte.id,
        clientNom: client.nom,
        clientType: client.type,
        expertId: c.id,
        serviceId: service?.id,
        domaine,
        prestation: prestation as PrestationDemande,
        objet: objet.trim(),
        besoin: besoin.trim(),
        objectif: objectif as ObjectifDemande,
        resultats,
        participants: formation ? nbParticipants : undefined,
        mode: mode as ModeIntervention,
        duree,
        budget: budget || undefined,
        periode: mission ? { du, au } : undefined,
        creneaux: rendezVousCourt ? creneaux : [],
        pieces: joints,
      })
      setEnvoyee(d)
      window.scrollTo(0, 0)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }

  const ariane = <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, { label: c.nom, to: ROUTES.consultant(c.id) }, { label: t('titre') }]} />
  if (envoyee)
    return (
      <>
        {ariane}
        <Carte className="items-center gap-3 p-6 text-center">
          <CircleCheck className="size-14 fill-success text-card" aria-hidden />
          <h1 className="text-titre-sm font-extrabold text-foreground">{t('envoyee.titre')}</h1>
          <p className="max-w-[520px] text-sm text-muted-foreground">{t('envoyee.texte', { consultant: c.nom, reference: envoyee.reference })}</p>
          <ol className="mt-2 flex w-full max-w-[520px] list-decimal flex-col gap-1.5 pl-5 text-left text-sm text-foreground-soft">
            <li>{t('envoyee.etape1', { consultant: c.nom })}</li>
            <li>{t('envoyee.etape2')}</li>
            <li>{t('envoyee.etape3')}</li>
          </ol>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Lien to={mesConsultationsDe(client.compte, 'demandes', envoyee.id)}>{t('envoyee.voir')}</Lien>
            </Button>
            <Button asChild variant="secondary">
              <Lien to={ROUTES.consultant(c.id)}>{t('retourPage')}</Lien>
            </Button>
          </div>
        </Carte>
      </>
    )

  const recap: [string, string][] = [
    [t('domaine'), domaines.find((d) => d.id === domaine)?.nom ?? ''],
    [t('prestation'), prestation ? tc(`consultation.prestationsService.${prestation as PrestationDemande}`) : ''],
    ...(service ? [[t('service'), service.titre] as [string, string]] : []),
    ...(formation ? [[t('participants'), participants] as [string, string]] : []),
    [t('objet'), objet],
    [t('besoin'), besoin],
    [t('objectif'), objectif ? tc(`consultation.objectifs.${objectif as ObjectifDemande}`) : ''],
    ...(resultats.length ? [[t('resultats'), resultats.map((r) => tc(`consultation.resultats.${r}`)).join(' · ')] as [string, string]] : []),
    [t('mode'), mode ? tc(`consultation.modes.${mode}`) : ''],
    [t('duree'), duree ? tc(`consultation.dureesDemande.${duree as Duree}`) : ''],
    ...(budget ? [[t('budget'), tc(`consultation.budgets.${budget as (typeof BUDGETS_DEMANDE)[number]}`)] as [string, string]] : []),
    mission
      ? [t('periode'), periodeValide ? t('periodeValeur', { du: formaterDate(du, 'abregee'), au: formaterDate(au, 'abregee') }) : '']
      : [t('creneaux'), creneaux.map((x) => `${formaterDate(x, 'jourMois')} ${formaterDate(x, 'heure')}`).join(' · ')],
    [t('etapes.documents'), t('nbDocuments', { count: pieces.length })],
  ]

  return (
    <>
      {ariane}
      <GrilleFiche aside={<RecapDemande c={c} service={service} mode={mode || undefined} titre={t('recap')} />}>
        <Carte className="gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
            <p className="text-sm text-muted-foreground">{t('sousTitre')}</p>
          </div>
          <BarreEtapes nombre={4} courante={etape} noms={ETAPES.map((e) => t(`etapes.${e}`))} />
          {etape === 0 && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="d-domaine" label={t('domaine')} requis erreur={erreur('domaine')}>
                  <ListeDeroulante recherche={tc('formulaire.rechercherDomaine')} id="d-domaine" invalide={!!erreur('domaine')} valeur={domaine} onChange={setDomaine} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} placeholder={t('domaineChoisir')} grand />
                </Champ>
                <Champ id="d-prestation" label={t('prestation')} requis erreur={erreur('prestation')}>
                  <ListeDeroulante id="d-prestation" invalide={!!erreur('prestation')} valeur={prestation} onChange={setPrestation} options={PRESTATIONS_DEMANDE.map((p) => ({ value: p, label: tc(`consultation.prestationsService.${p}`) }))} placeholder={t('prestationChoisir')} grand />
                </Champ>
              </div>
              <Champ id="d-service" label={t('service')} facultatif>
                <ListeDeroulante id="d-service" valeur={serviceId} onChange={choisirService} options={[{ value: AUCUN, label: t('aucunService') }, ...c.services.map((s) => ({ value: s.id, label: s.titre }))]} grand />
              </Champ>
              {formation && (
                <Champ id="d-participants" label={t('participants')} requis aide={t('participantsAide', { max: maxParticipants })} erreur={erreur('participants') && t('erreurs.participants', { max: maxParticipants })}>
                  <ChampTexte id="d-participants" type="number" inputMode="numeric" min={1} max={maxParticipants} placeholder={t('participantsExemple')} value={participants} onChange={(e) => setParticipants(e.target.value)} aria-invalid={!!erreur('participants') || undefined} className="sm:w-48" />
                </Champ>
              )}
              <Champ id="d-objet" label={t('objet')} requis erreur={erreur('objet')}>
                <ChampTexte id="d-objet" maxLength={120} placeholder={t('objetExemple')} value={objet} onChange={(e) => setObjet(e.target.value)} aria-invalid={!!erreur('objet') || undefined} />
              </Champ>
              <Champ id="d-besoin" label={t('besoin')} requis aide={t('besoinAide', { n: besoin.length })} erreur={erreur('besoin')}>
                <Textarea id="d-besoin" rows={5} maxLength={1000} value={besoin} onChange={(e) => setBesoin(e.target.value)} aria-invalid={!!erreur('besoin') || undefined} />
              </Champ>
              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-sm font-bold text-foreground">
                    {t('objectif')} <span className="text-destructive">*</span>
                  </legend>
                  <RadioGroup value={objectif} onValueChange={setObjectif} aria-label={t('objectif')} aria-invalid={!!erreur('objectif') || undefined} className="flex flex-col gap-2">
                    {OBJECTIFS_DEMANDE.map((o) => (
                      <RadioGroupOption key={o} value={o}>
                        {tc(`consultation.objectifs.${o}`)}
                      </RadioGroupOption>
                    ))}
                  </RadioGroup>
                  {erreur('objectif') && <p className="text-xs font-semibold text-destructive">{erreur('objectif')}</p>}
                </fieldset>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="mb-1.5 text-sm font-bold text-foreground">
                    {t('resultats')} <span className="font-normal text-muted-foreground">{t('facultatif')}</span>
                  </legend>
                  {RESULTATS_DEMANDE.map((r) => (
                    <CaseACocher key={r} label={tc(`consultation.resultats.${r}`)} checked={resultats.includes(r)} onCheckedChange={(v) => setResultats(basculer(resultats, r, v === true))} />
                  ))}
                </fieldset>
              </div>
            </div>
          )}
          {etape === 1 && (
            <div className="flex flex-col gap-4">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-bold text-foreground">
                  {t('mode')} <span className="text-destructive">*</span>
                </legend>
                <RadioGroup value={mode} onValueChange={(v) => setMode(v as ModeIntervention)} aria-label={t('mode')} aria-invalid={!!erreur('mode') || undefined} className="grid gap-2.5 sm:grid-cols-3">
                  {modes.map((m) => (
                    <RadioGroupCard key={m} value={m} className="px-3.5 py-3">
                      <b className="text-sm">{tc(`consultation.modes.${m}`)}</b>
                    </RadioGroupCard>
                  ))}
                </RadioGroup>
                {erreur('mode') && <p className="text-xs font-semibold text-destructive">{erreur('mode')}</p>}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="d-duree" label={t('duree')} requis erreur={erreur('duree')}>
                  <ListeDeroulante id="d-duree" invalide={!!erreur('duree')} valeur={duree} onChange={setDuree} options={DUREES_DEMANDE.map((d) => ({ value: d, label: tc(`consultation.dureesDemande.${d}`) }))} placeholder={t('dureeChoisir')} grand />
                </Champ>
                <Champ id="d-budget" label={t('budget')} facultatif aide={t('budgetAide')}>
                  <ListeDeroulante id="d-budget" valeur={budget} onChange={setBudget} options={BUDGETS_DEMANDE.map((b) => ({ value: b, label: tc(`consultation.budgets.${b}`) }))} placeholder={t('budgetChoisir')} grand />
                </Champ>
              </div>
              {!duree && <p className="rounded-md border border-border bg-muted px-3 py-3 text-sm text-muted-foreground">{t('quandAide')}</p>}
              {mission && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-sm font-bold text-foreground">
                    {t('periode')} <span className="text-destructive">*</span>
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Champ id="d-du" label={t('periodeDu')}>
                      <ChampTexte id="d-du" type="date" min={aujourdhui} value={du} onChange={(e) => setDu(e.target.value)} aria-invalid={!!erreur('periode') || undefined} />
                    </Champ>
                    <Champ id="d-au" label={t('periodeAu')}>
                      <ChampTexte id="d-au" type="date" min={du || aujourdhui} value={au} onChange={(e) => setAu(e.target.value)} aria-invalid={!!erreur('periode') || undefined} />
                    </Champ>
                  </div>
                  {erreur('periode') ? <p className="text-xs font-semibold text-destructive">{erreur('periode')}</p> : <p className="text-xs text-muted-foreground">{t('periodeAide')}</p>}
                </fieldset>
              )}
              {rendezVousCourt && (
                <div className="flex flex-col gap-2">
                  <b className="text-sm text-foreground">
                    {t('creneaux')} {libres.length > 0 && <span className="text-destructive">*</span>}
                  </b>
                  {libres.length > 0 && <p className="text-xs text-muted-foreground">{t('creneauxAide')}</p>}
                  <ChoixCreneau creneaux={libres} valeur={creneaux} onChange={setCreneaux} invalide={!!erreur('creneaux')} vide={t('aucunCreneau')} />
                  {erreur('creneaux') && <p className="text-xs font-semibold text-destructive">{erreur('creneaux')}</p>}
                </div>
              )}
            </div>
          )}
          {etape === 2 && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{t('documentsAide')}</p>
              {pieces.map((f, i) => (
                <span key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2.5 text-sm font-semibold">
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-destructive" aria-hidden />
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 font-normal text-muted-foreground">{tailleFichier(f.size)}</span>
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t('retirer', { nom: f.name })} onClick={() => setPieces(pieces.filter((_, j) => j !== i))}>
                    <X />
                  </Button>
                </span>
              ))}
              <BoutonFichier label={t('ajouterDocument')} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onFichier={ajouterPiece} className="self-start" />
            </div>
          )}
          {etape === 3 && (
            <div className="flex flex-col gap-3">
              <dl className="flex flex-col">
                {recap.map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="font-semibold break-words whitespace-pre-line text-foreground sm:text-right">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
              <Encadre ton="info">{t('info')}</Encadre>
              <CaseACocher label={t('conditions')} checked={accepte} onCheckedChange={(v) => setAccepte(v === true)} erreur={erreur('conditions') ?? ''} />
            </div>
          )}
          <PiedFormulaire modifie={!envoyee && (objet !== '' || besoin !== '')}>
            <Button type="button" variant="secondary" onClick={() => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: ROUTES.consultant(c.id) }))}>
              {etape > 0 ? t('precedent') : t('annuler')}
            </Button>
            <Button type="button" onClick={() => void suivant()} loading={envoi}>
              {etape === 3 ? t('envoyer') : t('continuer')}
            </Button>
          </PiedFormulaire>
        </Carte>
      </GrilleFiche>
    </>
  )
}
