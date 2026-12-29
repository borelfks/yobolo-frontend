import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { FileText, X } from 'lucide-react'
import { useConsultants, useDomainesActivite, type ConsultantResume } from '@/data/hooks'
import { ModesIntervention, PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { modesDuConsultant } from '@/modules/consultation/consultants/consultantsListing'
import { ETAPES_DEVIS, MAX_DEVIS } from '@/modules/consultation/consultants/consultantsDevis'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { Ariane, NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { BarreEtapes, CaseACocher, Champ, ChampTexte, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Checkbox } from '@/shared/shadcn/checkbox'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { ModeIntervention, PrestationDemande } from '@/shared/types'
import { MODES_INTERVENTION, PRESTATIONS_DEMANDE } from '@/shared/utils/consultation'
import { allerALErreur } from '@/shared/utils/erreurs'
import { cn } from '@/shared/utils/cn'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { demanderDevis } from '@/shared/utils/missions'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'
import { BUDGETS_DEVIS, DELAIS_DEVIS } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/**
 * « Demander un devis comparatif » (canevas, page 4) : la même demande à 2 ou
 * 3 consultants, en 3 étapes (Votre demande, Consultants, Envoi) ; la 4ᵉ,
 * « Comparer les devis », est dans « Mes consultations ». Chaque consultant est
 * prévenu et répond par un devis ; rien n'est payé avant d'en choisir un.
 */
export function DevisComparatif() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Demande />
      </ChargementDonnees>
    </div>
  )
}

function Demande() {
  const { t } = useTranslation('consultation', { keyPrefix: 'devis.demande' })
  const { t: td } = useTranslation('consultation', { keyPrefix: 'devis' })
  const { t: tr } = useTranslation('consultation')
  const { t: tc } = useTranslation()
  const [params] = useParametresRecherche()
  const navigate = useNavigate()
  const client = useClient()
  const domaines = useDomainesActivite()
 const motsDomaine = useMotsClesDomaines()
  const tous = useConsultants().filter((c) => c.id !== client?.compte.consultantId)
  const [etape, setEtape] = useState(0)
  const [ids, setIds] = useState<string[]>(() => (params.get('ids') ?? '').split(',').filter((id) => tous.some((c) => c.id === id)).slice(0, MAX_DEVIS))
  const [domaine, setDomaine] = useState(() => tous.find((c) => c.id === ids[0])?.domaines[0] ?? '')
  const [prestation, setPrestation] = useState('')
  const [titre, setTitre] = useState('')
  const [besoin, setBesoin] = useState('')
  const [delai, setDelai] = useState('')
  const [budget, setBudget] = useState('')
  const [mode, setMode] = useState<ModeIntervention | ''>('')
  const [pieces, setPieces] = useState<File[]>([])
  const [accepte, setAccepte] = useState(false)
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [envoyee, setEnvoyee] = useState(false)

  if (!client) return <MessagePage type="404" />
  const choisis = ids.flatMap((id) => tous.filter((c) => c.id === id))
  // Les consultants du domaine choisi d'abord.
  const proposes = tous.toSorted((a, b) => Number(b.domaines.includes(domaine)) - Number(a.domaines.includes(domaine)))
  const erreurs = {
    domaine: essai && etape === 0 && !domaine ? t('erreurs.domaine') : undefined,
    prestation: essai && etape === 0 && !prestation ? t('erreurs.prestation') : undefined,
    titre: essai && etape === 0 && titre.trim().length < 5 ? t('erreurs.titre') : undefined,
    besoin: essai && etape === 0 && besoin.trim().length < 30 ? t('erreurs.besoin') : undefined,
    delai: essai && etape === 0 && !delai ? t('erreurs.delai') : undefined,
    mode: essai && etape === 0 && !mode ? t('erreurs.mode') : undefined,
    consultants: essai && etape === 1 && choisis.length < 2 ? t('erreurs.consultants') : undefined,
    conditions: essai && etape === 2 && !accepte ? t('erreurs.conditions') : undefined,
  }
  const valide = [!!domaine && !!prestation && titre.trim().length >= 5 && besoin.trim().length >= 30 && !!delai && !!mode, choisis.length >= 2, accepte][etape]
  const basculer = (id: string, oui: boolean) => setIds(oui ? (ids.length < MAX_DEVIS ? [...ids, id] : ids) : ids.filter((x) => x !== id))
  const ajouterPiece = (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    if (pieces.length < 5) setPieces([...pieces, f])
  }
  const retour = () => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: ids.length ? ROUTES.comparer(ids) : ROUTES.consultation }))
  const suivant = async () => {
    setEssai(true)
    if (!valide) return allerALErreur()
    setEssai(false)
    if (etape < 2) return (setEtape(etape + 1), window.scrollTo(0, 0))
    setEnvoi(true)
    try {
      const joints = await Promise.all(pieces.map(async (f) => ({ nom: f.name, fichierId: (await joindreFichier(f)).id })))
      const dd = await demanderDevis(client, { titre: titre.trim(), domaine, prestation, besoin: besoin.trim(), delai, budget: budget || undefined, mode: mode as ModeIntervention, pieces: joints, expertIds: choisis.map((c) => c.id) })
      setEnvoyee(true)
      toast.success(t('envoyee', { count: choisis.length }))
      void navigate({ href: mesConsultationsDe(client.compte, 'devis', dd.id), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const nomDomaine = domaines.find((d) => d.id === domaine)?.nom ?? ''

  return (
    <>
      <Ariane items={[{ label: tr('ariane'), to: ROUTES.consultation }, ...(ids.length ? [{ label: tr('comparer.titre'), to: ROUTES.comparer(ids) }] : []), { label: t('titre') }]} />
      <GrilleFiche aside={<Colonne choisis={choisis} />}>
        <Carte className="gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
            <p className="text-sm text-muted-foreground">{t('sousTitre')}</p>
          </div>
          <BarreEtapes nombre={ETAPES_DEVIS.length} courante={etape} noms={ETAPES_DEVIS.map((e) => td(`etapes.${e}`))} />
          {etape === 0 && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="dv-domaine" label={t('domaine')} requis erreur={erreurs.domaine}>
                  <ListeDeroulante recherche={tc('formulaire.rechercherDomaine')} id="dv-domaine" valeur={domaine} onChange={setDomaine} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} placeholder={t('choisir')} grand />
                </Champ>
                <Champ id="dv-prestation" label={t('prestation')} requis erreur={erreurs.prestation}>
                  <ListeDeroulante id="dv-prestation" valeur={prestation} onChange={setPrestation} options={PRESTATIONS_DEMANDE.map((p) => ({ value: p, label: tc(`consultation.prestationsService.${p}`) }))} placeholder={t('choisir')} grand />
                </Champ>
              </div>
              <Champ id="dv-titre" label={t('titreDemande')} requis erreur={erreurs.titre}>
                <ChampTexte id="dv-titre" maxLength={120} placeholder={t('titreExemple')} value={titre} onChange={(e) => setTitre(e.target.value)} aria-invalid={!!erreurs.titre || undefined} />
              </Champ>
              <Champ id="dv-besoin" label={t('besoin')} requis aide={t('besoinAide', { n: besoin.length })} erreur={erreurs.besoin}>
                <Textarea id="dv-besoin" rows={5} maxLength={1000} value={besoin} onChange={(e) => setBesoin(e.target.value)} aria-invalid={!!erreurs.besoin || undefined} />
              </Champ>
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ id="dv-delai" label={t('delai')} requis erreur={erreurs.delai}>
                  <ListeDeroulante id="dv-delai" valeur={delai} onChange={setDelai} options={DELAIS_DEVIS.map((d) => ({ value: d, label: tc(`consultation.delaisDevis.${d}`) }))} placeholder={t('choisir')} grand />
                </Champ>
                <Champ id="dv-budget" label={t('budget')} facultatif>
                  <ListeDeroulante id="dv-budget" valeur={budget} onChange={setBudget} options={BUDGETS_DEVIS.map((b) => ({ value: b, label: tc(`consultation.budgetsDevis.${b}`) }))} placeholder={t('choisir')} grand />
                </Champ>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-bold text-foreground">
                  {t('mode')} <span className="text-destructive">*</span>
                </legend>
                <RadioGroup value={mode} onValueChange={(v) => setMode(v as ModeIntervention)} aria-label={t('mode')} className="grid gap-2.5 sm:grid-cols-3">
                  {MODES_INTERVENTION.map((m) => (
                    <RadioGroupCard key={m} value={m} className="px-3.5 py-3">
                      <b className="text-sm">{tc(`consultation.modes.${m}`)}</b>
                    </RadioGroupCard>
                  ))}
                </RadioGroup>
                {erreurs.mode && <p className="text-xs font-semibold text-destructive">{erreurs.mode}</p>}
              </fieldset>
              <div className="flex flex-col gap-2">
                <b className="text-sm text-foreground">
                  {t('documents')} <span className="font-normal text-muted-foreground">{t('facultatif')}</span>
                </b>
                {pieces.map((f, i) => (
                  <span key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2.5 text-sm font-semibold">
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="size-4 shrink-0 text-destructive" aria-hidden />
                      <span className="truncate">{f.name}</span>
                      <span className="shrink-0 font-normal text-muted-foreground">{tailleFichier(f.size)}</span>
                    </span>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={t('retirerDocument', { nom: f.name })} onClick={() => setPieces(pieces.filter((_, j) => j !== i))}>
                      <X />
                    </Button>
                  </span>
                ))}
                <BoutonFichier label={t('ajouterDocument')} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onFichier={ajouterPiece} className="self-start" />
              </div>
            </div>
          )}
          {etape === 1 && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <b className="text-sm text-foreground">{t('consultantsTitre', { max: MAX_DEVIS })}</b>
                <p className="text-sm text-muted-foreground">{t('consultantsAide')}</p>
              </div>
              <ul className="flex flex-col gap-2">
                {proposes.map((c) => {
                  const coche = ids.includes(c.id)
                  const plein = !coche && ids.length >= MAX_DEVIS
                  return (
                    <li key={c.id}>
                      <label className={cn('flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors', coche ? 'border-primary bg-primary-soft' : 'border-border hover:bg-row-hover', plein && 'cursor-not-allowed opacity-60')}>
                        <Checkbox checked={coche} disabled={plein} onCheckedChange={(v) => basculer(c.id, v === true)} className="mt-1" aria-label={c.nom} />
                        <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-11 text-sm" />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <b className="text-sm break-words text-foreground">{c.nom}</b>
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                            {[c.titre, c.ville].filter(Boolean).join(' · ')}
                            <NoteCourte note={c.note} nbAvis={c.nbAvis} />
                          </span>
                          <ModesIntervention modes={modesDuConsultant(c)} />
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              {erreurs.consultants && <p className="text-xs font-semibold text-destructive">{erreurs.consultants}</p>}
            </div>
          )}
          {etape === 2 && (
            <div className="flex flex-col gap-3">
              <dl className="flex flex-col">
                {[
                  [t('titreDemande'), titre],
                  [t('domaine'), nomDomaine],
                  [t('prestation'), prestation ? tc(`consultation.prestationsService.${prestation as PrestationDemande}`) : ''],
                  [t('besoin'), besoin],
                  [t('delai'), delai ? tc(`consultation.delaisDevis.${delai as 'semaines4'}`) : ''],
                  ...(budget ? [[t('budget'), tc(`consultation.budgetsDevis.${budget as 'moins200'}`)]] : []),
                  [t('mode'), mode ? tc(`consultation.modes.${mode}`) : ''],
                  [t('documents'), t('nbDocuments', { count: pieces.length })],
                  [t('envoyeeA'), choisis.map((c) => c.nom).join(', ')],
                  [t('auNomDe'), client.nom],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="font-semibold break-words whitespace-pre-line text-foreground sm:text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <Encadre ton="info">{t('info', { count: choisis.length - 1 })}</Encadre>
              <CaseACocher label={t('conditions')} checked={accepte} onCheckedChange={(v) => setAccepte(v === true)} erreur={erreurs.conditions ?? ''} />
            </div>
          )}
          <PiedFormulaire modifie={!envoyee && (titre !== '' || besoin !== '')}>
            <Button type="button" variant="secondary" onClick={retour}>
              {etape > 0 ? t('precedent') : ids.length ? t('retourComparaison') : t('annuler')}
            </Button>
            <Button type="button" onClick={() => void suivant()} loading={envoi}>
              {etape === 2 ? t('envoyer', { count: choisis.length }) : t(etape === 0 ? 'suivantConsultants' : 'suivantEnvoi')}
            </Button>
          </PiedFormulaire>
        </Carte>
      </GrilleFiche>
    </>
  )
}

/** La colonne de droite : les consultants choisis, et « Comment ça se passe ? ». */
function Colonne({ choisis }: { choisis: ConsultantResume[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'devis.demande' })
  return (
    <>
      <Carte className="gap-3 p-4">
        <TitreCarte className="text-base">{t('selection', { n: choisis.length, max: MAX_DEVIS })}</TitreCarte>
        {choisis.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('aucun')}</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {choisis.map((c) => (
              <li key={c.id} className="flex items-center gap-2.5">
                <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-9 text-xs" />
                <span className="flex min-w-0 flex-col">
                  <b className="text-sm break-words text-foreground">{c.nom}</b>
                  {c.titre && <span className="text-xs break-words text-muted-foreground">{c.titre}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Carte>
      <Carte className="gap-2 p-4">
        <TitreCarte className="text-base">{t('comment.titre')}</TitreCarte>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-foreground-soft">
          {(['un', 'deux', 'trois', 'quatre'] as const).map((k) => (
            <li key={k}>{t(`comment.${k}`)}</li>
          ))}
        </ol>
        <p className="text-sm font-semibold text-foreground">{t('comment.rien')}</p>
      </Carte>
    </>
  )
}
