import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck, FileText, X } from 'lucide-react'
import { useCollection } from '@/data'
import { useConsultantPublic, useDomainesExpertise } from '@/data/hooks'
import { ChampsPaiement } from '@/modules/consultation/consultants/components/ChampsPaiement'
import { ChoixCreneau } from '@/modules/consultation/consultants/components/ChoixCreneau'
import { RecapDemande } from '@/modules/consultation/consultants/components/RecapDemande'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { erreursPaiement, numeroDuPaiement, SAISIE_VIDE, type SaisiePaiement } from '@/modules/consultation/consultants/paiementClient'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte } from '@/shared/blocs/Fiche'
import { BarreEtapes, CaseACocher, Champ, ChampTexte, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, ModeIntervention, MomentJournee, ObjectifDemande, PrestationDemande, ResultatDemande } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { DUREES_DEMANDE, MODES_INTERVENTION, MOMENTS_JOURNEE, OBJECTIFS_DEMANDE, PRESTATIONS_DEMANDE, RESULTATS_DEMANDE } from '@/shared/utils/consultation'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { fcfa } from '@/shared/utils/format'
import { demander, mesConsultationsDe } from '@/shared/utils/rendezVous'
import { BUDGETS_DEMANDE, creneauxLibres, prixFixe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['besoin', 'modalites', 'documents', 'confirmation'] as const
const AUCUN = 'aucun'
type Duree = (typeof DUREES_DEMANDE)[number]
type Budget = (typeof BUDGETS_DEMANDE)[number]

/**
 * « Demander une consultation » et « Demander un devis » (images du client), en 4 étapes
 * (Besoin, Modalités, Documents, Confirmation), un seul formulaire :
 * - une **consultation** : des créneaux choisis dans le calendrier (3 au plus) ; avec un
 *   service à prix fixe, le client paie maintenant (rendez-vous confirmé dès que le
 *   consultant accepte, remboursé s'il refuse) ou après l'accord du consultant ;
 * - un **devis** (`?type=devis`, ou un service « sur devis ») : objectif, résultats attendus,
 *   période souhaitée ; rien n'est payé, le consultant répond par une proposition de mission.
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
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === id)
  const navigate = useNavigate()
  const [maintenant] = useState(() => new Date())
  const depart = c?.services.find((s) => s.id === params.get('service'))
  // Le genre est fixé à l'arrivée : un devis demandé, ou un service « sur devis ».
  const [devis] = useState(() => params.get('type') === 'devis' || depart?.tarification === 'devis')
  const [etape, setEtape] = useState(0)
  const [serviceId, setServiceId] = useState(depart?.id ?? AUCUN)
  const [domaine, setDomaine] = useState(() => depart?.domaine ?? (c?.domaines.length === 1 ? c.domaines[0]! : ''))
  const [prestation, setPrestation] = useState<string>(depart?.type === 'formation' ? 'formation' : (depart?.prestation ?? ''))
  const [objet, setObjet] = useState(depart?.titre ?? '')
  const [besoin, setBesoin] = useState('')
  const [objectif, setObjectif] = useState('')
  const [resultats, setResultats] = useState<ResultatDemande[]>([])
  const [mode, setMode] = useState<ModeIntervention | ''>('')
  const [duree, setDuree] = useState('')
  const [budget, setBudget] = useState('')
  const [negociable, setNegociable] = useState(false)
  // Un créneau choisi dans « Disponibilités » de la page publique arrive déjà coché.
  const [creneaux, setCreneaux] = useState<string[]>(() => (params.get('creneau') && !devis ? [params.get('creneau')!] : []))
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
  const [moments, setMoments] = useState<MomentJournee[]>([])
  const [pieces, setPieces] = useState<File[]>([])
  const [payerMaintenant, setPayerMaintenant] = useState(false)
  const [saisie, setSaisie] = useState<SaisiePaiement>(SAISIE_VIDE)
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
  const libres = creneauxLibres(dispo, rendezVous, 60, maintenant)
  const service = c.services.find((s) => s.id === serviceId)
  // « Payer maintenant » : seulement pour une consultation sur un service à prix fixe.
  const prix = devis ? undefined : prixFixe(service)
  const paye = payerMaintenant && prix !== undefined
  const aujourdhui = jourISO(maintenant)
  const erreursPaie = paye ? erreursPaiement(saisie, maintenant) : {}
  const periodeValide = !!du && !!au && du >= aujourdhui && au >= du
  const regles = [
    { domaine: !domaine, prestation: !prestation, objet: objet.trim().length < 5, besoin: besoin.trim().length < 30, objectif: devis && !objectif },
    { mode: !mode, creneaux: !devis && creneaux.length === 0 && libres.length > 0, periode: devis && !periodeValide },
    {},
    { paiement: Object.keys(erreursPaie).length > 0, conditions: !accepte },
  ] as Record<string, boolean>[]
  const fautes = regles[etape]!
  const erreur = (k: string) => (essai && fautes[k] ? t(`erreurs.${k}` as 'erreurs.objet') : undefined)
  const montrees = essai ? Object.fromEntries(Object.entries(erreursPaie).map(([k, v]) => [k, tr(`paiement.erreurs.${v}`)])) : {}

  const ajouterPiece = (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    if (pieces.length < 5) setPieces([...pieces, f])
  }
  const choisirService = (v: string) => {
    setServiceId(v)
    const s = c.services.find((x) => x.id === v)
    if (!objet && s) setObjet(s.titre)
    if (!domaine && s?.domaine) setDomaine(s.domaine)
    if (!prestation && s) setPrestation(s.type === 'formation' ? 'formation' : (s.prestation ?? ''))
  }
  const basculer = <T,>(liste: T[], v: T, oui: boolean) => (oui ? [...liste, v] : liste.filter((x) => x !== v))
  const suivant = async () => {
    setEssai(true)
    if (Object.values(fautes).some(Boolean)) {
      if (etape === 3) toast.error(fautes.paiement ? t('erreurs.paiement') : t('erreurs.conditions'))
      return
    }
    setEssai(false)
    if (etape < 3) return setEtape(etape + 1)
    setEnvoi(true)
    try {
      const joints = await Promise.all(pieces.map(async (f) => ({ nom: f.name, fichierId: (await joindreFichier(f)).id })))
      const d = await demander(
        {
          genre: devis ? 'devis' : 'consultation',
          clientCompteId: client.compte.id,
          clientNom: client.nom,
          clientType: client.type,
          expertId: c.id,
          serviceId: service?.id,
          domaine,
          prestation: prestation as PrestationDemande,
          objet: objet.trim(),
          besoin: besoin.trim(),
          mode: mode as ModeIntervention,
          duree: duree || undefined,
          budget: budget || undefined,
          negociable: devis ? negociable : undefined,
          creneaux: devis ? [] : creneaux,
          ...(devis ? { objectif: objectif as ObjectifDemande, resultats, periode: { du, au }, moments } : {}),
          pieces: joints,
        },
        paye ? { montant: prix!, libelle: service!.titre, moyen: saisie.moyen, numero: numeroDuPaiement(saisie) } : undefined,
      )
      setEnvoyee(d)
      window.scrollTo(0, 0)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }

  const titre = devis ? t('titreDevis') : t('titre')
  const ariane = <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, { label: c.nom, to: ROUTES.consultant(c.id) }, { label: titre }]} />
  if (envoyee)
    return (
      <>
        {ariane}
        <Carte className="items-center gap-3 p-6 text-center">
          <CircleCheck className="size-14 fill-success text-card" aria-hidden />
          <h1 className="text-titre-sm font-extrabold text-foreground">{devis ? t('envoyee.titreDevis') : t('envoyee.titre')}</h1>
          <p className="max-w-[520px] text-sm text-muted-foreground">{t('envoyee.texte', { consultant: c.nom, reference: envoyee.reference })}</p>
          <ol className="mt-2 flex w-full max-w-[520px] list-decimal flex-col gap-1.5 pl-5 text-left text-sm text-foreground-soft">
            <li>{devis ? t('envoyee.etape1Devis', { consultant: c.nom }) : envoyee.paiementId ? t('envoyee.etape1Paye', { consultant: c.nom }) : t('envoyee.etape1', { consultant: c.nom })}</li>
            <li>{t('envoyee.etape2')}</li>
            <li>{devis ? t('envoyee.etape3Devis') : envoyee.paiementId ? t('envoyee.etape3Paye', { montant: fcfa(prix ?? 0) }) : t('envoyee.etape3')}</li>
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

  const nomDomaine = domaines.find((d) => d.id === domaine)?.nom ?? ''
  const recap: [string, string][] = [
    [t('domaine'), nomDomaine],
    [t('prestation'), prestation ? tc(`consultation.prestationsService.${prestation as PrestationDemande}`) : ''],
    ...(service ? [[t('service'), service.titre] as [string, string]] : []),
    [t('objet'), objet],
    [devis ? t('description') : t('besoin'), besoin],
    ...(devis && objectif ? [[t('objectif'), tc(`consultation.objectifs.${objectif as ObjectifDemande}`)] as [string, string]] : []),
    ...(devis && resultats.length ? [[t('resultats'), resultats.map((r) => tc(`consultation.resultats.${r}`)).join(' · ')] as [string, string]] : []),
    [t('mode'), mode ? tc(`consultation.modes.${mode}`) : ''],
    ...(duree ? [[devis ? t('dureeEstimee') : t('duree'), tc(`consultation.dureesDemande.${duree as Duree}`)] as [string, string]] : []),
    ...(budget ? [[t('budget'), tc(`consultation.budgets.${budget as Budget}`) + (negociable ? ` · ${t('negociableCourt')}` : '')] as [string, string]] : []),
    ...(devis
      ? [
          [t('periode'), du && au ? t('periodeValeur', { du: formaterDate(du, 'abregee'), au: formaterDate(au, 'abregee') }) : ''] as [string, string],
          ...(moments.length ? [[t('moments'), moments.map((m) => tc(`consultation.moments.${m}`)).join(' · ')] as [string, string]] : []),
        ]
      : [[t('creneaux'), creneaux.map((x) => `${formaterDate(x, 'jourMois')} ${formaterDate(x, 'heure')}`).join(' · ') || '—'] as [string, string]]),
    [t('etapes.documents'), t('nbDocuments', { count: pieces.length })],
  ]

  return (
    <>
      {ariane}
      <GrilleFiche aside={<RecapDemande c={c} service={service} mode={mode || undefined} titre={devis ? t('recapDevis') : t('recap')} />}>
        <Carte className="gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold text-foreground">{titre}</h1>
            <p className="text-sm text-muted-foreground">{devis ? t('sousTitreDevis') : t('sousTitre')}</p>
          </div>
          <BarreEtapes nombre={4} courante={etape} noms={ETAPES.map((e) => t(`etapes.${e}`))} />
          {etape === 0 && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="d-domaine" label={t('domaine')} requis erreur={erreur('domaine')}>
                  <ListeDeroulante id="d-domaine" valeur={domaine} onChange={setDomaine} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} placeholder={t('domaineChoisir')} grand />
                </Champ>
                <Champ id="d-prestation" label={t('prestation')} requis erreur={erreur('prestation')}>
                  <ListeDeroulante id="d-prestation" valeur={prestation} onChange={setPrestation} options={PRESTATIONS_DEMANDE.map((p) => ({ value: p, label: tc(`consultation.prestationsService.${p}`) }))} placeholder={t('prestationChoisir')} grand />
                </Champ>
              </div>
              <Champ id="d-service" label={t('service')} facultatif>
                <ListeDeroulante id="d-service" valeur={serviceId} onChange={choisirService} options={[{ value: AUCUN, label: t('aucunService') }, ...c.services.map((s) => ({ value: s.id, label: s.titre }))]} grand />
              </Champ>
              <Champ id="d-objet" label={t('objet')} requis erreur={erreur('objet')}>
                <ChampTexte id="d-objet" maxLength={120} placeholder={t('objetExemple')} value={objet} onChange={(e) => setObjet(e.target.value)} aria-invalid={!!erreur('objet') || undefined} />
              </Champ>
              <Champ id="d-besoin" label={devis ? t('description') : t('besoin')} requis aide={t('besoinAide', { n: besoin.length })} erreur={erreur('besoin')}>
                <Textarea id="d-besoin" rows={5} maxLength={1000} placeholder={devis ? t('descriptionExemple') : undefined} value={besoin} onChange={(e) => setBesoin(e.target.value)} aria-invalid={!!erreur('besoin') || undefined} />
              </Champ>
              {devis && (
                <>
                  <Champ id="d-objectif" label={t('objectif')} requis erreur={erreur('objectif')}>
                    <ListeDeroulante id="d-objectif" valeur={objectif} onChange={setObjectif} options={OBJECTIFS_DEMANDE.map((o) => ({ value: o, label: tc(`consultation.objectifs.${o}`) }))} placeholder={t('objectifChoisir')} grand />
                  </Champ>
                  <fieldset className="flex flex-col gap-2.5">
                    <legend className="mb-1.5 text-sm font-bold text-foreground">
                      {t('resultats')} <span className="font-normal text-muted-foreground">{t('facultatif')}</span>
                    </legend>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {RESULTATS_DEMANDE.map((r) => (
                        <CaseACocher key={r} label={tc(`consultation.resultats.${r}`)} checked={resultats.includes(r)} onCheckedChange={(v) => setResultats(basculer(resultats, r, v === true))} />
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
            </div>
          )}
          {etape === 1 && (
            <div className="flex flex-col gap-4">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-bold text-foreground">
                  {t('mode')} <span className="text-destructive">*</span>
                </legend>
                <RadioGroup value={mode} onValueChange={(v) => setMode(v as ModeIntervention)} aria-label={t('mode')} className="grid gap-2.5 sm:grid-cols-3">
                  {modes.map((m) => (
                    <RadioGroupCard key={m} value={m} className="px-3.5 py-3">
                      <b className="text-sm">{tc(`consultation.modes.${m}`)}</b>
                    </RadioGroupCard>
                  ))}
                </RadioGroup>
                {erreur('mode') && <p className="text-xs font-semibold text-destructive">{erreur('mode')}</p>}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="d-duree" label={devis ? t('dureeEstimee') : t('duree')} facultatif>
                  <ListeDeroulante id="d-duree" valeur={duree} onChange={setDuree} options={DUREES_DEMANDE.map((d) => ({ value: d, label: tc(`consultation.dureesDemande.${d}`) }))} placeholder={t('dureeChoisir')} grand />
                </Champ>
                <Champ id="d-budget" label={t('budget')} facultatif aide={t('budgetAide')}>
                  <ListeDeroulante id="d-budget" valeur={budget} onChange={setBudget} options={BUDGETS_DEMANDE.map((b) => ({ value: b, label: tc(`consultation.budgets.${b}`) }))} placeholder={t('budgetChoisir')} grand />
                </Champ>
              </div>
              {devis ? (
                <>
                  <CaseACocher label={t('negociable')} checked={negociable} onCheckedChange={(v) => setNegociable(v === true)} />
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1.5 text-sm font-bold text-foreground">
                      {t('periode')} <span className="text-destructive">*</span>
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Champ id="d-du" label={t('periodeDu')}>
                        <ChampTexte id="d-du" type="date" min={aujourdhui} value={du} onChange={(e) => setDu(e.target.value)} aria-invalid={!!erreur('periode') || undefined} />
                      </Champ>
                      <Champ id="d-au" label={t('periodeAu')}>
                        <ChampTexte id="d-au" type="date" min={du || aujourdhui} value={au} onChange={(e) => setAu(e.target.value)} aria-invalid={!!erreur('periode') || undefined} />
                      </Champ>
                    </div>
                    {erreur('periode') && <p className="text-xs font-semibold text-destructive">{erreur('periode')}</p>}
                  </fieldset>
                  <fieldset className="flex flex-col gap-2.5">
                    <legend className="mb-1.5 text-sm font-bold text-foreground">
                      {t('moments')} <span className="font-normal text-muted-foreground">{t('facultatif')}</span>
                    </legend>
                    <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                      {MOMENTS_JOURNEE.map((m) => (
                        <CaseACocher key={m} label={tc(`consultation.moments.${m}`)} checked={moments.includes(m)} onCheckedChange={(v) => setMoments(basculer(moments, m, v === true))} />
                      ))}
                    </div>
                  </fieldset>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <b className="text-sm text-foreground">
                    {t('creneaux')} <span className="text-destructive">*</span>
                  </b>
                  <p className="text-xs text-muted-foreground">{t('creneauxAide')}</p>
                  <ChoixCreneau creneaux={libres} valeur={creneaux} onChange={setCreneaux} max={3} invalide={!!erreur('creneaux')} />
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
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col">
                {recap.map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="font-semibold break-words whitespace-pre-line text-foreground sm:text-right">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
              {prix !== undefined && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-sm font-bold text-foreground">{t('quandPayer')}</legend>
                  <RadioGroup value={payerMaintenant ? 'maintenant' : 'apres'} onValueChange={(v) => setPayerMaintenant(v === 'maintenant')} aria-label={t('quandPayer')} className="grid gap-2.5 sm:grid-cols-2">
                    <RadioGroupCard value="maintenant" className="items-start px-3.5 py-3">
                      <span className="flex flex-col gap-0.5">
                        <b className="text-sm">{t('payerMaintenant', { montant: fcfa(prix) })}</b>
                        <span className="text-meta text-muted-foreground">{t('payerMaintenantTexte')}</span>
                      </span>
                    </RadioGroupCard>
                    <RadioGroupCard value="apres" className="items-start px-3.5 py-3">
                      <span className="flex flex-col gap-0.5">
                        <b className="text-sm">{t('payerApres')}</b>
                        <span className="text-meta text-muted-foreground">{t('payerApresTexte')}</span>
                      </span>
                    </RadioGroupCard>
                  </RadioGroup>
                </fieldset>
              )}
              {paye && <ChampsPaiement valeur={saisie} onChange={setSaisie} erreurs={montrees} />}
              <Encadre ton="info">{devis ? t('infoDevis') : paye ? t('infoPaye', { montant: fcfa(prix!) }) : t('info')}</Encadre>
              <CaseACocher label={t('conditions')} checked={accepte} onCheckedChange={(v) => setAccepte(v === true)} />
            </div>
          )}
          <PiedFormulaire modifie={!envoyee && (objet !== '' || besoin !== '')}>
            <Button type="button" variant="secondary" onClick={() => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: ROUTES.consultant(c.id) }))}>
              {etape > 0 ? t('precedent') : t('annuler')}
            </Button>
            <Button type="button" onClick={() => void suivant()} loading={envoi}>
              {etape < 3 ? t('continuer') : devis ? t('envoyerDevis') : paye ? t('envoyerPayer', { montant: fcfa(prix!) }) : t('envoyer')}
            </Button>
          </PiedFormulaire>
        </Carte>
      </GrilleFiche>
    </>
  )
}
