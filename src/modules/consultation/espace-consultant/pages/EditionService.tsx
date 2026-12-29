import { useMemo, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, X } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useDomainesActivite } from '@/data/hooks'
import { LigneSession } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { useInscritsTexte } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { ChampsSession } from '@/modules/consultation/espace-consultant/components/ChampsSession'
import { erreursSession, MODES_SESSION, saisieSession, versSession, type ErreursSession, type SaisieSession } from '@/modules/consultation/espace-consultant/espaceSessions'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { CartePro, LigneReglage, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { CaseACocher, Champ, ChampTexte, Encadre, ListeDeroulante, ListeEtiquettes, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Expert, FormatFormation, ModeIntervention, PrestationService, ServiceConsultant, TarificationService, TypeService } from '@/shared/types'
import { DUREES_FORMATION, DUREES_MAX_SEANCE, DUREES_PACK, DUREES_SEANCE, dureeEnClair, FORMATS_FORMATION, MODES_INTERVENTION, PRESTATIONS_SERVICE, TARIFICATIONS, TYPES_SERVICE } from '@/shared/utils/consultation'
import { allerALErreur } from '@/shared/utils/erreurs'
import { fcfa } from '@/shared/utils/format'
import { creerSession, etatSession, resumerSessions } from '@/shared/utils/formations'
import { Lien } from '@/shared/ui/Lien'
import { aChange } from '@/shared/utils/modifications'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/** Un montant tapé (« 40 000 ») en nombre ; vide ou invalide : NaN. */
const montant = (v: string) => (v.replace(/\s/g, '') === '' ? NaN : Number(v.replace(/\s/g, '')))
/** Un montant pour le champ (« 40 000 ») ; vide s'il n'y en a pas. */
const champMontant = (n?: number) => (n === undefined ? '' : new Intl.NumberFormat('fr-FR').format(n).replace(/ | /g, ' '))

/**
 * « Créer un service » / « Créer une formation » / « Créer un pack » et
 * « Modifier le service » (canevas, page 5). Publié tout de suite, sans
 * brouillon. Consultation : type de prestation, tarification (à l'heure, au
 * forfait, sur devis), forfait de plusieurs séances, livrables ; formation :
 * format, attestation, « sur site » pour une équipe, et **ses sessions**
 * (obligatoires, autant qu'il veut : chacune ses dates, ses horaires, son
 * lieu, ses places et le prix d'une place ; publiées avec la formation, qui
 * en reprend le prix, les places, la durée et les modes : rien n'est saisi
 * deux fois) ; pack : ce qu'il comprend, durée en mois. Consultation et pack :
 * domaine, prix, modes d'intervention, adresse des locaux.
 */
export function EditionService() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Edition />
    </ChargementDonnees>
  )
}

function Edition() {
  const { id } = useParams({ strict: false }) as { id?: string }
  const [params] = useParametresRecherche()
  const moi = useMoiConsultant()
  const service = useCollection('servicesConsultant').find((s) => s.id === id)
  if (!moi || (id && (!service || service.expertId !== moi.id))) return <MessagePage type="404" />
  const demande = params.get('type')
  const type: TypeService = service?.type ?? (demande === 'formation' || demande === 'pack' ? demande : 'consultation')
  return <Formulaire key={service?.id ?? type} moi={moi} service={service} typeDepart={type} />
}

function Formulaire({ moi, service, typeDepart }: { moi: Expert; service?: ServiceConsultant; typeDepart: TypeService }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'edition' })
  const { t: ts } = useTranslation('consultant', { keyPrefix: 'services' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const domaines = useDomainesActivite()
 const motsDomaine = useMotsClesDomaines()
  const inscritsTexte = useInscritsTexte()
  const [maintenant] = useState(() => new Date())
  // Les sessions à venir déjà publiées (elles se gèrent sur leur page), et celles saisies ici, publiées avec la formation.
  const publiees = useCollection('sessionsFormation')
    .filter((s) => !!service && s.serviceId === service.id && etatSession(s, maintenant) !== 'passee')
    .toSorted((a, b) => a.quand.localeCompare(b.quand))
  // L'adresse de ses locaux : celle d'un autre de ses services, sinon celle de son inscription.
  const adresseConnue = useCollection('servicesConsultant').find((s) => s.expertId === moi.id && s.adresse)?.adresse ?? moi.adresse ?? ''
  const creation = !service
  const schema = useMemo(
    () =>
      z
        .object({
          type: z.enum(TYPES_SERVICE),
          prestation: z.string(),
          format: z.string(),
          domaine: z.string().min(1, t('erreurs.domaine')),
          titre: z.string().trim().min(3, t('erreurs.titre')),
          description: z.string().trim().min(20, t('erreurs.description')),
          duree: z.string(),
          dureeMax: z.string(),
          tarification: z.string(),
          tarif: z.string(),
          forfait: z.boolean(),
          seances: z.string(),
          prixForfait: z.string(),
          livrables: z.array(z.string()),
          attestation: z.boolean(),
          modes: z.array(z.enum(MODES_INTERVENTION)),
          adresse: z.string(),
          actif: z.boolean(),
        })
        .superRefine((v, ctx) => {
          // Une formation : le prix, les places, les modes et le lieu sont ceux de ses sessions.
          if (v.type === 'formation') return
          const devis = v.type === 'consultation' && v.tarification === 'devis'
          if (!devis && !(montant(v.tarif) >= 1000)) ctx.addIssue({ code: 'custom', path: ['tarif'], message: t('erreurs.tarif') })
          if (v.modes.length === 0) ctx.addIssue({ code: 'custom', path: ['modes'], message: t('erreurs.modes') })
          if (v.type === 'pack' && v.livrables.length < 2) ctx.addIssue({ code: 'custom', path: ['livrables'], message: t('erreurs.contenu') })
          if (v.modes.includes('presentiel') && v.adresse.trim().length < 5) ctx.addIssue({ code: 'custom', path: ['adresse'], message: t('erreurs.adresse') })
          if (v.type === 'consultation' && !devis && v.forfait) {
            const n = Number(v.seances)
            if (!(n >= 2 && n <= 20)) ctx.addIssue({ code: 'custom', path: ['seances'], message: t('erreurs.seances') })
            else if (!(montant(v.prixForfait) > 0 && montant(v.prixForfait) < montant(v.tarif) * n)) ctx.addIssue({ code: 'custom', path: ['prixForfait'], message: t('erreurs.prixForfait') })
          }
        }),
    [t],
  )
  const depart = () => ({
    type: typeDepart,
    prestation: service?.prestation ?? 'conseil',
    format: service?.format ?? 'formation',
    domaine: service?.domaine ?? moi.domaines[0] ?? '',
    titre: service?.titre ?? '',
    description: service?.description ?? '',
    duree: String(service?.type === 'pack' ? (service.dureeMois ?? 3) : (service?.duree ?? (typeDepart === 'formation' ? 420 : typeDepart === 'pack' ? 3 : (moi.preferences?.duree ?? 60)))),
    dureeMax: String((service?.type === 'pack' ? service.dureeMoisMax : service?.dureeMax) ?? ''),
    tarification: service?.tarification ?? 'heure',
    tarif: champMontant(service?.tarif),
    forfait: !!service?.forfait,
    seances: String(service?.forfait?.seances ?? 4),
    prixForfait: champMontant(service?.forfait?.prix),
    livrables: service?.livrables ?? [],
    attestation: service?.attestation ?? true,
    modes: (service?.modes ?? moi.preferences?.modes ?? moi.modes ?? []) as ModeIntervention[],
    adresse: service?.adresse ?? adresseConnue,
    actif: service?.actif ?? true,
  })
  const { register, handleSubmit, watch, setValue, reset, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: depart() })
  const e = formState.errors
  const v = watch()
  const valider = formState.isSubmitted
  // Les sessions saisies ici (une nouvelle formation commence avec une) ; une autre reprend la précédente, sauf ses dates.
  const sessionVide = (): SaisieSession => saisieSession({ mode: 'enLigne', adresse: adresseConnue, places: 20 })
  const [sessions, setSessions] = useState<SaisieSession[]>(() => (creation && typeDepart === 'formation' ? [sessionVide()] : []))
  const ajouterSession = () => {
    const derniere = sessions.at(-1)
    setSessions([...sessions, derniere ? { ...derniere, du: '', au: '' } : sessionVide()])
  }
  const [essaiSessions, setEssaiSessions] = useState(false)
  const erreursDes = (liste: SaisieSession[]): ErreursSession[] => liste.map((s) => erreursSession(s, new Date()))
  const erreursSessions = essaiSessions && v.type === 'formation' ? erreursDes(sessions) : []
  // Une formation a au moins une session à venir : publiée, ou saisie ici.
  const sansSession = v.type === 'formation' && publiees.length + sessions.length === 0
  const modifie = aChange(v, depart()) || (!creation && sessions.length > 0)
  const devis = v.type === 'consultation' && v.tarification === 'devis'
  const net = montant(v.tarif) >= 1000 ? fcfa(Math.round(montant(v.tarif) * 0.9)) : null
  const choisir = (champ: 'prestation' | 'format' | 'domaine' | 'duree' | 'tarification') => (x: string) => setValue(champ, x, { shouldValidate: valider, shouldDirty: true })
  const libelleDuree = (m: number) => {
    const d = dureeEnClair(m)
    return d.cle === 'jours' ? tc('consultation.duree.jours', { count: d.n }) : tc(`consultation.duree.${d.cle}`, { n: d.n })
  }
  // La durée la plus longue : celles qui dépassent la plus courte, ou aucune (une seule durée).
  const dureesMax = [
    { value: '', label: t('champs.dureeMaxAucune') },
    ...(v.type === 'pack' ? DUREES_PACK.filter((m) => m > Number(v.duree)).map((m) => ({ value: String(m), label: tc('consultation.duree.mois', { count: m }) })) : DUREES_MAX_SEANCE.filter((m) => m > Number(v.duree)).map((m) => ({ value: String(m), label: libelleDuree(m) }))),
  ]
  const durees = v.type === 'pack' ? DUREES_PACK.map((m) => ({ value: String(m), label: tc('consultation.duree.mois', { count: m }) })) : (v.type === 'formation' ? DUREES_FORMATION : DUREES_SEANCE).map((m) => ({ value: String(m), label: libelleDuree(m) }))

  const enregistrer = handleSubmit(async (x) => {
    if (x.type === 'formation' && (sansSession || erreursDes(sessions).some((e) => Object.keys(e).length > 0))) {
      allerALErreur()
      return
    }
    const tarification = x.type === 'consultation' ? (x.tarification as TarificationService) : undefined
    const sansPrix = tarification === 'devis'
    const champs: Omit<ServiceConsultant, 'id'> = {
      expertId: moi.id,
      type: x.type,
      titre: x.titre.trim(),
      description: x.description.trim(),
      domaine: x.domaine,
      prestation: x.type === 'consultation' ? (x.prestation as PrestationService) : undefined,
      format: x.type === 'formation' ? (x.format as FormatFormation) : undefined,
      tarification,
      // Une formation : repris de ses sessions (`resumerSessions`).
      tarif: x.type === 'formation' ? service?.tarif : sansPrix ? undefined : montant(x.tarif),
      duree: x.type === 'formation' ? service?.duree : x.type === 'pack' ? undefined : Number(x.duree),
      dureeMax: x.type === 'consultation' && Number(x.dureeMax) > Number(x.duree) ? Number(x.dureeMax) : undefined,
      dureeMois: x.type === 'pack' ? Number(x.duree) : undefined,
      dureeMoisMax: x.type === 'pack' && Number(x.dureeMax) > Number(x.duree) ? Number(x.dureeMax) : undefined,
      forfait: x.type === 'consultation' && !sansPrix && x.forfait ? { seances: Number(x.seances), prix: montant(x.prixForfait) } : undefined,
      livrables: x.type === 'pack' && x.livrables.length ? x.livrables : undefined,
      participants: x.type === 'formation' ? service?.participants : undefined,
      attestation: x.type === 'formation' ? x.attestation : undefined,
      modes: x.modes,
      adresse: x.type === 'formation' ? service?.adresse : x.modes.includes('presentiel') ? x.adresse.trim() : undefined,
      actif: x.actif,
      le: service?.le ?? new Date().toISOString(),
    }
    try {
      const enregistre = service ? { ...champs, id: service.id } : await data.create('servicesConsultant', champs, 'srv')
      if (service) await data.put('servicesConsultant', enregistre)
      if (x.type === 'formation') {
        for (const s of sessions) await creerSession(enregistre, versSession(s))
        await resumerSessions(enregistre.id)
      }
      toast.success(service ? t('enregistre') : t('publie'))
      void navigate({ href: ROUTES.espaceConsultant.services, ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })

  const titre = creation ? t(`titres.${v.type}`) : t('titres.modifier')
  const formation = v.type === 'formation'
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace titre={titre} sousTitre={creation ? t('sousTitre') : t('sousTitreModifier')} miettes={[{ label: ts('titre'), to: ROUTES.espaceConsultant.services }, { label: titre }]} />
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          setEssaiSessions(true)
          void enregistrer(ev)
        }}
      >
        <CartePro titre={t(`sections.service.${v.type}`)}>
          {creation && (
            <Champ id="s-type" label={t('champs.type')} requis>
              <ToggleGroup type="single" variant="outline" value={v.type} onValueChange={(x) => {
                  if (!x) return
                  setValue('type', x as TypeService, { shouldDirty: true })
                  // La durée par défaut du nouveau type (une séance, une journée de formation, trois mois de pack).
                  setValue('duree', x === 'formation' ? '420' : x === 'pack' ? '3' : String(moi.preferences?.duree ?? 60))
                  setValue('dureeMax', '')
                  if (x === 'formation' && sessions.length === 0) setSessions([sessionVide()])
                }} className="flex-wrap justify-start gap-2" aria-label={t('champs.type')}>
                {TYPES_SERVICE.map((x) => (
                  <ToggleGroupItem key={x} value={x}>
                    {tc(`consultation.typesService.${x}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Champ>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {v.type === 'consultation' && (
              <Champ id="s-prestation" label={t('champs.prestation')} requis>
                <ListeDeroulante id="s-prestation" valeur={v.prestation} onChange={choisir('prestation')} options={PRESTATIONS_SERVICE.map((p) => ({ value: p, label: tc(`consultation.prestationsService.${p}`) }))} grand />
              </Champ>
            )}
            {formation && (
              <Champ id="s-format" label={t('champs.format')} requis>
                <ListeDeroulante id="s-format" valeur={v.format} onChange={choisir('format')} options={FORMATS_FORMATION.map((f) => ({ value: f, label: tc(`consultation.formats.${f}`) }))} grand />
              </Champ>
            )}
            <Champ id="s-domaine" label={t('champs.domaine')} requis erreur={e.domaine?.message} className={v.type === 'pack' ? 'sm:col-span-2' : undefined}>
              <ListeDeroulante recherche={tc('formulaire.rechercherDomaine')} id="s-domaine" valeur={v.domaine} onChange={choisir('domaine')} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} invalide={!!e.domaine} grand />
            </Champ>
            <Champ id="s-titre" label={t('champs.titre')} requis erreur={e.titre?.message} className="sm:col-span-2">
              <ChampTexte id="s-titre" maxLength={120} placeholder={t(`champs.titreExemple.${v.type}`)} aria-invalid={!!e.titre || undefined} {...register('titre')} />
            </Champ>
            <Champ id="s-description" label={t('champs.description')} requis aide={t(`champs.descriptionAide.${v.type}`)} erreur={e.description?.message} className="sm:col-span-2">
              <Textarea id="s-description" rows={3} maxLength={800} aria-invalid={!!e.description || undefined} {...register('description')} />
            </Champ>
          </div>
          {/* Ce que comprend un pack (images du client) ; plus de livrables pour une consultation (2026-12-23). */}
          {v.type === 'pack' && (
            <Champ id="s-livrables" label={t('champs.contenu')} requis aide={t('champs.ajouterAide')} erreur={e.livrables?.message}>
              <ListeEtiquettes id="s-livrables" valeurs={v.livrables} onChange={(x) => setValue('livrables', x, { shouldValidate: valider, shouldDirty: true })} placeholder={t('champs.contenuExemple')} invalide={!!e.livrables} />
            </Champ>
          )}
          {formation && (
            <div className="flex flex-col gap-2.5">
              <CaseACocher label={t('champs.attestation')} checked={v.attestation} onCheckedChange={(c) => setValue('attestation', c === true, { shouldDirty: true })} />
              <CaseACocher label={t('champs.surSiteEquipe')} checked={v.modes.includes('surSite')} onCheckedChange={(c) => setValue('modes', [...v.modes.filter((m) => m !== 'surSite'), ...(c === true ? (['surSite'] as const) : [])], { shouldDirty: true })} />
            </div>
          )}
        </CartePro>

        {!formation && (
        <CartePro titre={t(`sections.prix.${v.type === 'pack' ? 'pack' : 'consultation'}`)}>
          {v.type === 'consultation' && (
            <Champ id="s-tarification" label={t('champs.tarification')} requis>
              <ToggleGroup type="single" variant="outline" value={v.tarification} onValueChange={(x) => x && choisir('tarification')(x)} className="flex-wrap justify-start gap-2" aria-label={t('champs.tarification')}>
                {TARIFICATIONS.map((x) => (
                  <ToggleGroupItem key={x} value={x}>
                    {tc(`consultation.tarifications.${x}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Champ>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {devis ? (
              <Encadre ton="info" className="sm:col-span-2">{t('champs.devisInfo')}</Encadre>
            ) : (
              <Champ id="s-tarif" label={t(`champs.tarif.${v.type === 'consultation' ? (v.tarification === 'heure' ? 'heure' : 'forfait') : 'pack'}`)} requis erreur={e.tarif?.message}>
                <ChampTexte id="s-tarif" inputMode="numeric" maxLength={12} aria-invalid={!!e.tarif || undefined} {...register('tarif')} />
              </Champ>
            )}
            <Champ id="s-duree" label={t(`champs.duree.${v.type === 'pack' ? 'pack' : 'consultation'}`)} requis>
              <ListeDeroulante
                id="s-duree"
                valeur={v.duree}
                onChange={(x) => {
                  choisir('duree')(x)
                  // La durée la plus longue reste plus longue que la plus courte.
                  if (Number(v.dureeMax) <= Number(x)) setValue('dureeMax', '', { shouldDirty: true })
                }}
                options={durees}
                grand
              />
            </Champ>
            {/* « 1 à 2 h », « 1 à 3 mois » : la durée la plus longue, facultative (2026-12-23). */}
            <Champ id="s-duree-max" label={t('champs.dureeMax')} facultatif aide={t('champs.dureeMaxAide')}>
              <ListeDeroulante id="s-duree-max" valeur={v.dureeMax} onChange={(x) => setValue('dureeMax', x, { shouldDirty: true })} options={dureesMax} grand />
            </Champ>
          </div>
          {v.type === 'consultation' && !devis && (
            <>
              <LigneReglage titre={t('champs.forfait')} aide={t('champs.forfaitAide')}>
                <Switch checked={v.forfait} onCheckedChange={(c) => setValue('forfait', c, { shouldValidate: valider, shouldDirty: true })} aria-label={t('champs.forfait')} />
              </LigneReglage>
              {v.forfait && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Champ id="s-seances" label={t('champs.seances')} requis erreur={e.seances?.message}>
                    <ChampTexte id="s-seances" inputMode="numeric" maxLength={2} aria-invalid={!!e.seances || undefined} {...register('seances')} />
                  </Champ>
                  <Champ id="s-prixForfait" label={t('champs.prixForfait')} requis aide={montant(v.tarif) > 0 && Number(v.seances) > 0 ? t('champs.prixForfaitAide', { prix: fcfa(montant(v.tarif) * Number(v.seances)) }) : undefined} erreur={e.prixForfait?.message}>
                    <ChampTexte id="s-prixForfait" inputMode="numeric" maxLength={12} aria-invalid={!!e.prixForfait || undefined} {...register('prixForfait')} />
                  </Champ>
                </div>
              )}
            </>
          )}
          {net && <Encadre ton="info">{t('champs.frais', { net })}</Encadre>}
        </CartePro>
        )}

        {!formation && (
        <CartePro titre={t('sections.modes')}>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="sr-only">{t('champs.modes')}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5">
              {MODES_INTERVENTION.map((m) => (
                <CaseACocher key={m} label={tc(`consultation.modes.${m}`)} checked={v.modes.includes(m)} onCheckedChange={(c) => setValue('modes', MODES_INTERVENTION.filter((x) => (x === m ? c === true : v.modes.includes(x))), { shouldValidate: valider, shouldDirty: true })} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t('champs.modesAide')}</p>
            {e.modes && <p className="text-xs font-semibold text-destructive">{e.modes.message}</p>}
          </fieldset>
          {v.modes.includes('presentiel') && (
            <Champ id="s-adresse" label={t('champs.adresse')} requis aide={t('champs.adresseAide')} erreur={e.adresse?.message}>
              <ChampTexte id="s-adresse" maxLength={160} aria-invalid={!!e.adresse || undefined} {...register('adresse')} />
            </Champ>
          )}
          {v.modes.includes('surSite') && <Encadre ton="info">{t('champs.surSiteInfo')}</Encadre>}
        </CartePro>
        )}

        {formation && (
          <CartePro
            titre={
              <>
                {t('sections.sessions')} <span className="text-destructive">*</span>
              </>
            }
            description={t('sections.sessionsAide')}
          >
            {publiees.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-foreground">{t('champs.sessionsPubliees', { count: publiees.length })}</h3>
                <div className="rounded-lg border border-border px-4">
                  {publiees.map((s) => (
                    <LigneSession key={s.id} s={s} places={inscritsTexte(s)} />
                  ))}
                </div>
                {service && (
                  <Lien to={ROUTES.espaceConsultant.sessions(service.id)} className="self-start text-sm font-bold text-primary hover:underline">
                    {t('champs.gererSessions')}
                  </Lien>
                )}
              </div>
            )}
            {sessions.map((s, i) => (
              <fieldset key={i} className="flex flex-col gap-4 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <legend className="float-left text-base font-extrabold text-foreground">{t('champs.sessionN', { n: publiees.length + i + 1 })}</legend>
                  {/* Une formation garde au moins une session. */}
                  {publiees.length + sessions.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setSessions(sessions.filter((_, j) => j !== i))}>
                      <X aria-hidden />
                      {t('champs.retirerSession')}
                    </Button>
                  )}
                </div>
                <ChampsSession
                  id={`s-session-${i}`}
                  v={s}
                  onChange={(x) => setSessions(sessions.map((y, j) => (j === i ? x : y)))}
                  erreurs={erreursSessions[i] ?? {}}
                  modes={MODES_SESSION}
                />
              </fieldset>
            ))}
            {sansSession && essaiSessions && <p className="text-xs font-semibold text-destructive">{t('erreurs.sessions')}</p>}
            <Button type="button" variant="secondary" size="md" className="self-start" onClick={ajouterSession}>
              <Plus aria-hidden />
              {sessions.length + publiees.length > 0 ? t('champs.ajouterAutreSession') : t('champs.ajouterSession')}
            </Button>
          </CartePro>
        )}

        <CartePro titre={t('sections.publication')}>
          <LigneReglage titre={t('champs.actif')} aide={t('champs.actifAide')}>
            <Switch checked={v.actif} onCheckedChange={(c) => setValue('actif', c, { shouldDirty: true })} aria-label={t('champs.actif')} />
          </LigneReglage>
        </CartePro>
        <PiedFormulaire modifie={modifie}>
          <Button type="button" variant="secondary" onClick={() => {
              if (creation) void navigate({ href: ROUTES.espaceConsultant.services })
              else {
                reset(depart())
                setSessions([])
              }
            }} disabled={!creation && !modifie}>
            {t('annuler')}
          </Button>
          <Button type="submit" loading={formState.isSubmitting} disabled={!creation && !modifie}>
            {creation ? t(`publier.${v.type}`) : t('enregistrer')}
          </Button>
        </PiedFormulaire>
      </form>
    </div>
  )
}
