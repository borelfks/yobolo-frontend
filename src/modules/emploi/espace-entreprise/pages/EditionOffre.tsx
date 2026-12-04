import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { addDays } from 'date-fns'
import { data, useCollection } from '@/data'
import { useDecoupage, useDomainesActivite, useLanguesEmploi } from '@/data/hooks'
import { CartePro, EntetePro, ListeLibre, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { CaseACocher, Champ, Conseil, ListeDeroulante, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import type { ExperienceDemandee, Lieu, ModeTravail, NiveauEtudes, Offre, PermisCode, TypeContrat } from '@/shared/types'
import { jourISO } from '@/shared/utils/dates'
import { CONTRATS, CONTRATS_A_DUREE, EXPERIENCES, MODES_TRAVAIL, NIVEAUX_ETUDES } from '@/shared/utils/emploi'
import { villeDuLieu } from '@/shared/utils/geographie'
import { ROUTES } from '@/shared/utils/routes'
import { BandeauValidation } from '@/modules/emploi/espace-entreprise/components/BandeauValidation'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const
/** Une nouvelle offre reste ouverte 30 jours par défaut. */
const JOURS_PAR_DEFAUT = 30
const chiffres = (v: string) => v.replace(/\D/g, '')
const PERMIS: PermisCode[] = ['A', 'B', 'C', 'D', 'E']

/**
 * « Publier une offre » (canevas « Entreprise › Publier une offre ») : le
 * poste, la description, le profil recherché, la candidature. Sert aussi à
 * modifier une offre (`/offres/:id/modifier`) et à en dupliquer une (`?copie=`).
 */
export function EditionOffre() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={4} />}>
      <Edition />
    </ChargementDonnees>
  )
}

function Edition() {
  const { id } = useParams({ strict: false }) as { id?: string }
  const [recherche] = useParametresRecherche()
  const { entreprise, offres, aujourdhui, peutPublier } = useMonEntreprise()
  const existante = offres.find((o) => o.id === id)
  const modele = existante ?? offres.find((o) => o.id === recherche.get('copie'))
  if (!entreprise) return <MessagePage type="404" />
  if (id && !existante) return <MessagePage type="404" />
  return <Formulaire key={id ?? 'nouvelle'} entrepriseId={entreprise.id} lieuSiege={entreprise} avantagesEntreprise={entreprise.avantages ?? []} domainesEntreprise={entreprise.domaines} offre={existante} modele={modele} aujourdhui={aujourdhui} peutPublier={peutPublier || !!existante} bandeau={<BandeauValidation entreprise={entreprise} />} />
}

function Formulaire({ entrepriseId, lieuSiege, avantagesEntreprise, domainesEntreprise, offre, modele, aujourdhui, peutPublier, bandeau }: { entrepriseId: string; lieuSiege: Partial<Lieu>; avantagesEntreprise: string[]; domainesEntreprise: string[]; offre?: Offre; modele?: Offre; aujourdhui: Date; peutPublier: boolean; bandeau: ReactNode }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'edition' })
  const { t: tc } = useTranslation()
  const { t: te } = useTranslation('entreprise')
  const navigate = useNavigate()
  const { arrondissements } = useDecoupage()
  const [missions, setMissions] = useState<string[]>(modele?.missions ?? [])
  const [competences, setCompetences] = useState<string[]>(modele?.competences ?? [])
  const [diplomesSouhaites, setDiplomesSouhaites] = useState<string[]>(modele?.diplomesSouhaites ?? [])
  const [avantages, setAvantages] = useState<string[]>(modele?.avantages ?? avantagesEntreprise)
  const [langues, setLangues] = useState<string[]>(modele?.langues ?? ['Français'])
  const [permis, setPermis] = useState<PermisCode[]>(modele?.permis ?? [])
  const [erreurLangues, setErreurLangues] = useState(false)
  // Les langues que l'admin propose, et celles déjà choisies (même désactivées depuis).
  const proposees = useLanguesEmploi()
  const LANGUES = [...proposees, ...langues.filter((l) => !proposees.includes(l))]
  const aujourdhuiISO = jourISO(aujourdhui)

  const schema = useMemo(
    () =>
      z
        .object({
          titre: z.string().trim().min(3, t('erreurs.titre')),
          domaines: z.array(z.string()).min(1, t('erreurs.domaine')),
          postes: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, t('erreurs.postes')),
          contrat: z.string(),
          dureeMois: z.string(),
          mode: z.string(),
          region: z.string().min(1, t('erreurs.lieu')),
          departement: z.string().min(1, t('erreurs.lieu')),
          arrondissement: z.string().min(1, t('erreurs.lieu')),
          quartier: z.string(),
          salaireMin: z.string(),
          salaireMax: z.string(),
          description: z.string().trim().min(30, t('erreurs.description')),
          niveau: z.string().min(1, t('erreurs.niveau')),
          experience: z.string().min(1, t('erreurs.experience')),
          dateLimite: z.string().refine((v) => !!v && v >= aujourdhuiISO, t('erreurs.dateLimite')),
          lettre: z.boolean(),
          diplomes: z.boolean(),
        })
        .refine((v) => !CONTRATS_A_DUREE.includes(v.contrat as TypeContrat) || Number(chiffres(v.dureeMois)) >= 1, { path: ['dureeMois'], message: t('erreurs.duree') })
        .refine((v) => !chiffres(v.salaireMin) || !chiffres(v.salaireMax) || Number(chiffres(v.salaireMax)) >= Number(chiffres(v.salaireMin)), { path: ['salaireMax'], message: t('erreurs.salaire') }),
    [t, aujourdhuiISO],
  )
  const lieu = modele ?? lieuSiege
  // Tous les domaines de YIBOLO (pas seulement ceux de l'entreprise), et ceux de l'offre désactivés depuis.
  const actifs = useDomainesActivite()
  const anciens = useCollection('domainesExpertise').filter((d) => modele?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))
  const domaines = [...actifs, ...anciens]
  const { register, handleSubmit, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      titre: modele?.titre ?? '',
      // Par défaut, le premier domaine de l'entreprise ; elle en choisit d'autres parmi tous ceux de YIBOLO.
      domaines: modele?.domaines ?? domainesEntreprise.slice(0, 1),
      postes: String(modele?.postes ?? 1),
      contrat: modele?.contrat ?? 'CDI',
      dureeMois: modele?.dureeMois ? String(modele.dureeMois) : '',
      mode: modele?.mode ?? 'site',
      region: lieu.region ?? '',
      departement: lieu.departement ?? '',
      arrondissement: lieu.arrondissement ?? '',
      quartier: lieu.quartier ?? '',
      salaireMin: modele?.salaireMin ? String(modele.salaireMin) : '',
      salaireMax: modele?.salaireMax ? String(modele.salaireMax) : '',
      description: modele?.description ?? '',
      niveau: modele?.niveau ?? '',
      experience: modele?.experience ?? '',
      // Une offre modifiée garde sa date ; une nouvelle (ou une copie) reste ouverte 30 jours.
      dateLimite: offre?.dateLimite ?? jourISO(addDays(aujourdhui, JOURS_PAR_DEFAUT)),
      lettre: modele?.lettre ?? true,
      diplomes: modele?.diplomes ?? false,
    },
  })
  const e = formState.errors
  const contrat = watch('contrat') as TypeContrat
  const valeurLieu: Lieu = { region: watch('region'), departement: watch('departement'), arrondissement: watch('arrondissement'), quartier: watch('quartier') }
  const valider = formState.isSubmitted
  // Une offre modifiée : « Enregistrer » reste gris tant que rien n'a changé (une nouvelle se publie toujours).
  const saisie = { ...watch(), missions, competences, diplomesSouhaites, avantages, langues, permis }
  const [depart] = useState(saisie)
  const change = aChange(saisie, depart)
  const modifie = !offre || change

  const enregistrer = handleSubmit(async (v) => {
    if (!peutPublier) return void toast.warning(te('validation.publicationBloquee'))
    if (!langues.length) return setErreurLangues(true)
    const champs: Omit<Offre, 'id' | 'le'> = {
      entrepriseId,
      titre: v.titre.trim(),
      domaines: v.domaines,
      postes: Number(v.postes),
      contrat: v.contrat as TypeContrat,
      dureeMois: CONTRATS_A_DUREE.includes(v.contrat as TypeContrat) ? Number(chiffres(v.dureeMois)) : undefined,
      mode: v.mode as ModeTravail,
      region: v.region,
      departement: v.departement,
      arrondissement: v.arrondissement,
      ville: villeDuLieu(v, arrondissements),
      quartier: v.quartier.trim() || undefined,
      salaireMin: chiffres(v.salaireMin) ? Number(chiffres(v.salaireMin)) : undefined,
      salaireMax: chiffres(v.salaireMax) ? Number(chiffres(v.salaireMax)) : undefined,
      description: v.description.trim(),
      missions,
      niveau: v.niveau as NiveauEtudes,
      experience: v.experience as ExperienceDemandee,
      competences,
      diplomesSouhaites,
      langues,
      permis,
      avantages,
      dateLimite: v.dateLimite,
      lettre: v.lettre,
      diplomes: v.diplomes,
      // Prolongée au-delà d'aujourd'hui, une offre fermée par sa date limite se rouvre ; fermée par l'entreprise, elle le reste.
      fermee: offre?.fermee,
    }
    try {
      if (offre) await data.update('offres', offre.id, champs)
      else await data.create('offres', { ...champs, le: new Date().toISOString() }, 'offre')
      toast.success(offre ? t('modifiee', { offre: champs.titre }) : t('publiee', { offre: champs.titre }))
      void navigate({ href: ROUTES.entreprise.offres, ignoreBlocker: true })
    } catch (erreur) {
      console.error(erreur)
      toast.error(tc('errors.save'))
    }
  })

  return (
    <div className="flex flex-col gap-2">
      {bandeau}
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: te('offres.fil'), to: ROUTES.entreprise.offres }, { label: offre ? t('titreModifier') : t('titreNouvelle') }]}
        titre={offre ? t('titreModifier') : t('titreNouvelle')}
        sousTitre={t('sousTitre')}
      />
      <form noValidate onSubmit={(ev) => void enregistrer(ev)} className="flex flex-col gap-2">
        <CartePro titre={t('poste')}>
          <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Champ id="o-titre" label={t('intitule')} requis erreur={e.titre?.message}>
              <Input id="o-titre" placeholder={t('intituleExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
            </Champ>
            <Champ id="o-postes" label={t('postes')} erreur={e.postes?.message}>
              <Input id="o-postes" inputMode="numeric" aria-invalid={!!e.postes || undefined} {...register('postes')} />
            </Champ>
          </div>
          <Champ id="o-domaines" label={t('domaine')} requis aide={e.domaines ? undefined : t('domaineAide')} erreur={e.domaines?.message} className="lg:max-w-[50%]">
            <ListeMultiple id="o-domaines" valeurs={watch('domaines')} onChange={(v) => setValue('domaines', v, { shouldValidate: valider })} placeholder={t('choisirDomaine')} invalide={!!e.domaines} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
          </Champ>
          <Champ id="o-contrat" label={t('contrat')} requis>
            <ToggleGroup id="o-contrat" type="single" variant="outline" value={contrat} onValueChange={(v) => v && setValue('contrat', v, { shouldValidate: valider })} aria-label={t('contrat')} className="flex-wrap">
              {CONTRATS.map((c) => (
                <ToggleGroupItem key={c} value={c}>
                  {tc(`emploi.contrats.${c}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Champ>
          {CONTRATS_A_DUREE.includes(contrat) && (
            <Champ id="o-duree" label={t('duree')} requis erreur={e.dureeMois?.message} className="max-w-[240px]">
              <Input id="o-duree" inputMode="numeric" placeholder={t('dureeExemple')} aria-invalid={!!e.dureeMois || undefined} {...register('dureeMois')} />
            </Champ>
          )}
          <Champ id="o-mode" label={t('mode')} requis>
            <ToggleGroup id="o-mode" type="single" variant="outline" value={watch('mode')} onValueChange={(v) => v && setValue('mode', v)} aria-label={t('mode')} className="flex-wrap">
              {MODES_TRAVAIL.map((m) => (
                <ToggleGroupItem key={m} value={m}>
                  {tc(`emploi.modes.${m}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Champ>
          <ChampsLieu
            titre={t('lieu')}
            aide={t('lieuAide')}
            valeur={valeurLieu}
            onChange={(l) => {
              for (const k of LIEU) setValue(k, l[k], { shouldValidate: valider })
            }}
            erreurs={{ region: e.region?.message, departement: e.departement?.message, arrondissement: e.arrondissement?.message }}
          />
          <Champ id="o-salaire-min" label={t('salaire')} facultatif aide={t('salaireAide')} erreur={e.salaireMax?.message}>
            <div className="flex flex-wrap items-center gap-2.5">
              <Input id="o-salaire-min" inputMode="numeric" aria-label={t('salaireDe')} placeholder={t('salaireDe')} className="w-[200px] max-sm:flex-1" {...register('salaireMin')} />
              <span className="text-sm text-muted-foreground">{t('salaireA')}</span>
              <Input inputMode="numeric" aria-label={t('salaireA')} placeholder={t('salaireA')} aria-invalid={!!e.salaireMax || undefined} className="w-[200px] max-sm:flex-1" {...register('salaireMax')} />
              <b className="text-sm">{t('fcfa')}</b>
            </div>
          </Champ>
        </CartePro>
        <CartePro titre={t('description')}>
          <Champ id="o-description" label={t('descriptionPoste')} requis erreur={e.description?.message}>
            <Textarea id="o-description" className="h-[140px]" placeholder={t('descriptionExemple')} aria-invalid={!!e.description || undefined} {...register('description')} />
          </Champ>
          <Champ id="o-missions" label={t('missions')}>
            <ListeLibre id="o-missions" valeurs={missions} onChange={setMissions} textes={{ aria: (n) => t('mission', { n }), retirer: (n) => t('retirerMission', { n }), ajouter: t('ajouter'), exemple: t('missionExemple') }} />
          </Champ>
          <Champ id="o-avantages" label={t('avantages')} facultatif aide={t('avantagesAide')}>
            <ListeLibre id="o-avantages" valeurs={avantages} onChange={setAvantages} maxLength={80} textes={{ aria: (n) => t('avantage', { n }), retirer: (n) => t('retirerAvantage', { n }), ajouter: t('ajouter'), exemple: t('avantageExemple') }} />
          </Champ>
        </CartePro>
        <CartePro titre={t('profil')}>
          <div className="grid items-start gap-3.5 lg:grid-cols-2">
            <Champ id="o-niveau" label={t('niveau')} requis erreur={e.niveau?.message}>
              <ListeDeroulante id="o-niveau" valeur={watch('niveau')} onChange={(v) => setValue('niveau', v, { shouldValidate: valider })} placeholder={t('choisirNiveau')} invalide={!!e.niveau} options={NIVEAUX_ETUDES.map((n) => ({ value: n, label: tc(`emploi.niveaux.${n}`) }))} />
            </Champ>
            <Champ id="o-experience" label={t('experience')} requis erreur={e.experience?.message}>
              <ListeDeroulante id="o-experience" valeur={watch('experience')} onChange={(v) => setValue('experience', v, { shouldValidate: valider })} placeholder={t('choisirExperience')} invalide={!!e.experience} options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))} />
            </Champ>
          </div>
          <Champ id="o-competences" label={t('competences')}>
            <ListeLibre id="o-competences" valeurs={competences} onChange={setCompetences} maxLength={60} textes={{ aria: (n) => t('competence', { n }), retirer: (n) => t('retirerCompetence', { n }), ajouter: t('ajouter'), exemple: t('competenceExemple') }} />
          </Champ>
          <Champ id="o-langues" label={t('langues')} requis aide={t('languesAide')} erreur={erreurLangues ? t('erreurs.langues') : undefined}>
            <ToggleGroup
              id="o-langues"
              type="multiple"
              variant="outline"
              value={langues}
              onValueChange={(v) => {
                setLangues(LANGUES.filter((l) => v.includes(l)))
                setErreurLangues(false)
              }}
              aria-label={t('langues')}
              className="flex-wrap"
            >
              {LANGUES.map((l) => (
                <ToggleGroupItem key={l} value={l}>
                  {l}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Champ>
          <Champ id="o-diplomes-souhaites" label={t('diplomesSouhaites')} facultatif aide={t('diplomesSouhaitesAide')}>
            <ListeLibre id="o-diplomes-souhaites" valeurs={diplomesSouhaites} onChange={setDiplomesSouhaites} maxLength={120} textes={{ aria: (n) => t('diplomeSouhaite', { n }), retirer: (n) => t('retirerDiplome', { n }), ajouter: t('ajouter'), exemple: t('diplomeExemple') }} />
          </Champ>
          <Champ id="o-permis" label={t('permis')} facultatif className="lg:max-w-[50%]">
            <ListeMultiple id="o-permis" valeurs={permis} onChange={(v) => setPermis(PERMIS.filter((x) => v.includes(x)))} placeholder={t('nonDemande')} options={PERMIS.map((x) => ({ value: x, label: t('permisCode', { code: x }) }))} />
          </Champ>
        </CartePro>
        <CartePro titre={t('candidature')}>
          <Champ id="o-limite" label={t('dateLimite')} requis aide={t('dateLimiteAide')} erreur={e.dateLimite?.message} className="max-w-[320px]">
            <Input id="o-limite" type="date" min={aujourdhuiISO} aria-invalid={!!e.dateLimite || undefined} {...register('dateLimite')} />
          </Champ>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-sm font-bold text-foreground">{t('pieces')}</legend>
            <CaseACocher label={`${t('cv')} ${t('cvAide')}`} checked disabled />
            <CaseACocher label={t('lettre')} checked={watch('lettre')} onCheckedChange={(v) => setValue('lettre', v === true)} />
            <CaseACocher label={t('diplomesPiece')} checked={watch('diplomes')} onCheckedChange={(v) => setValue('diplomes', v === true)} />
          </fieldset>
          <Conseil titre={t('conseilTitre')}>{t('conseil')}</Conseil>
        </CartePro>
        <PiedFormulaire modifie={change}>
          <Button asChild variant="outline">
            <Lien to={ROUTES.entreprise.offres}>{t('annuler')}</Lien>
          </Button>
          <Button type="submit" loading={formState.isSubmitting} disabled={!peutPublier || !modifie}>
            {offre ? t('enregistrer') : t('publier')}
          </Button>
        </PiedFormulaire>
      </form>
    </div>
  )
}
