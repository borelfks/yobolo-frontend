import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck, FileText, X } from 'lucide-react'
import { useCollection } from '@/data'
import { useConsultantPublic } from '@/data/hooks'
import { ChoixCreneau } from '@/modules/consultation/consultants/components/ChoixCreneau'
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
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, ModeIntervention } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { MODES_INTERVENTION } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { demander, mesConsultationsDe } from '@/shared/utils/rendezVous'
import { BUDGETS_DEMANDE, creneauxLibres } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['besoin', 'modalites', 'documents', 'confirmation'] as const
const AUCUN = 'aucun'

/**
 * « Demander une consultation » (canevas, page 6) : un besoin plus large
 * qu'un service, ou un service sur devis, en 4 étapes (Besoin, Modalités,
 * Documents, Confirmation). Rien n'est payé : le consultant accepte un des
 * créneaux souhaités (le client paie alors pour confirmer) ou refuse.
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
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === id)
  const navigate = useNavigate()
  const [maintenant] = useState(() => new Date())
  const [etape, setEtape] = useState(0)
  const [serviceId, setServiceId] = useState(() => c?.services.find((s) => s.id === params.get('service'))?.id ?? AUCUN)
  const [objet, setObjet] = useState(() => c?.services.find((s) => s.id === params.get('service'))?.titre ?? '')
  const [besoin, setBesoin] = useState('')
  const [mode, setMode] = useState<ModeIntervention | ''>('')
  const [budget, setBudget] = useState('')
  // Un créneau choisi dans « Disponibilités » de la page publique arrive déjà coché.
  const [creneaux, setCreneaux] = useState<string[]>(() => (params.get('creneau') ? [params.get('creneau')!] : []))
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
  const libres = creneauxLibres(dispo, rendezVous, 60, maintenant)
  const service = c.services.find((s) => s.id === serviceId)
  const erreurs = {
    objet: essai && etape === 0 && objet.trim().length < 5 ? t('erreurs.objet') : undefined,
    besoin: essai && etape === 0 && besoin.trim().length < 30 ? t('erreurs.besoin') : undefined,
    mode: essai && etape === 1 && !mode ? t('erreurs.mode') : undefined,
    creneaux: essai && etape === 1 && creneaux.length === 0 && libres.length > 0 ? t('erreurs.creneaux') : undefined,
  }
  const valide = [objet.trim().length >= 5 && besoin.trim().length >= 30, !!mode && (creneaux.length > 0 || libres.length === 0), true, accepte][etape]

  const ajouterPiece = (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    if (pieces.length < 5) setPieces([...pieces, f])
  }
  const suivant = async () => {
    setEssai(true)
    if (!valide) return void (etape === 3 && toast.error(t('erreurs.conditions')))
    setEssai(false)
    if (etape < 3) return setEtape(etape + 1)
    setEnvoi(true)
    try {
      const joints = await Promise.all(pieces.map(async (f) => ({ nom: f.name, fichierId: (await joindreFichier(f)).id })))
      const d = await demander({ clientCompteId: client.compte.id, clientNom: client.nom, clientType: client.type, expertId: c.id, serviceId: service?.id, objet: objet.trim(), besoin: besoin.trim(), mode: mode as ModeIntervention, budget: budget || undefined, creneaux, pieces: joints })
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
              <Champ id="d-service" label={t('service')} facultatif>
                <ListeDeroulante id="d-service" valeur={serviceId} onChange={(v) => (setServiceId(v), !objet && setObjet(c.services.find((s) => s.id === v)?.titre ?? ''))} options={[{ value: AUCUN, label: t('aucunService') }, ...c.services.map((s) => ({ value: s.id, label: s.titre }))]} grand />
              </Champ>
              <Champ id="d-objet" label={t('objet')} requis erreur={erreurs.objet}>
                <ChampTexte id="d-objet" maxLength={120} placeholder={t('objetExemple')} value={objet} onChange={(e) => setObjet(e.target.value)} aria-invalid={!!erreurs.objet || undefined} />
              </Champ>
              <Champ id="d-besoin" label={t('besoin')} requis aide={t('besoinAide', { n: besoin.length })} erreur={erreurs.besoin}>
                <Textarea id="d-besoin" rows={5} maxLength={1000} value={besoin} onChange={(e) => setBesoin(e.target.value)} aria-invalid={!!erreurs.besoin || undefined} />
              </Champ>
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
                {erreurs.mode && <p className="text-xs font-semibold text-destructive">{erreurs.mode}</p>}
              </fieldset>
              <Champ id="d-budget" label={t('budget')} facultatif aide={t('budgetAide')}>
                <ListeDeroulante id="d-budget" valeur={budget} onChange={setBudget} options={BUDGETS_DEMANDE.map((b) => ({ value: b, label: tc(`consultation.budgets.${b}`) }))} placeholder={t('budgetChoisir')} grand />
              </Champ>
              <div className="flex flex-col gap-2">
                <b className="text-sm text-foreground">
                  {t('creneaux')} <span className="text-destructive">*</span>
                </b>
                <p className="text-xs text-muted-foreground">{t('creneauxAide')}</p>
                <ChoixCreneau creneaux={libres} valeur={creneaux} onChange={setCreneaux} max={3} invalide={!!erreurs.creneaux} />
                {erreurs.creneaux && <p className="text-xs font-semibold text-destructive">{erreurs.creneaux}</p>}
              </div>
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
                {[
                  [t('objet'), objet],
                  [t('besoin'), besoin],
                  [t('mode'), mode ? tc(`consultation.modes.${mode}`) : ''],
                  ...(budget ? [[t('budget'), tc(`consultation.budgets.${budget as (typeof BUDGETS_DEMANDE)[number]}`)]] : []),
                  [t('creneaux'), creneaux.map((x) => `${formaterDate(x, 'jourMois')} ${formaterDate(x, 'heure')}`).join(' · ') || '—'],
                  [t('etapes.documents'), t('nbDocuments', { count: pieces.length })],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="font-semibold break-words whitespace-pre-line text-foreground sm:text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <Encadre ton="info">{t('info')}</Encadre>
              <CaseACocher label={t('conditions')} checked={accepte} onCheckedChange={(v) => setAccepte(v === true)} />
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
