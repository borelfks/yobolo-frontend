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
import { actifsDansLOrdre, estActif } from '@/shared/utils/referentiels'
import { useDecoupage, useDomainesActivite, useLanguesEmploi } from '@/data/hooks'
import { CartePro, EntetePro, ListeLibre, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { CaseACocher, Champ, Conseil, ListeDeroulante, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import type { ExperienceDemandee, FinancementApprentissage, Lieu, ModeTravail, NiveauEtudes, Offre, PermisCode, TypeContrat, TypeEmploi } from '@/shared/types'
import { jourISO } from '@/shared/utils/dates'
import { aUneDuree, CONTRATS, ICONE_CONTRAT, TYPES_EMPLOI, EXPERIENCES, FINANCEMENTS, LANGUES_OFFICIELLES, MODES_TRAVAIL, NIVEAUX_ETUDES } from '@/shared/utils/emploi'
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
 * Un **apprentissage** (demande du 2026-12-05) a ses champs : places, coût
 * (payant ou gratuit, pas de salaire), début, ce qu'on apprend et ce qu'on obtient,
 * âge minimum, matériel à apporter ; pas d'expérience ; CV facultatif.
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
  return <Formulaire key={id ?? 'nouvelle'} entrepriseId={entreprise.id} lieuSiege={entreprise} domainesEntreprise={entreprise.domaines} offre={existante} modele={modele} aujourdhui={aujourdhui} peutPublier={peutPublier || !!existante} bandeau={<BandeauValidation entreprise={entreprise} />} />
}

function Formulaire({ entrepriseId, lieuSiege, domainesEntreprise, offre, modele, aujourdhui, peutPublier, bandeau }: { entrepriseId: string; lieuSiege: Partial<Lieu>; domainesEntreprise: string[]; offre?: Offre; modele?: Offre; aujourdhui: Date; peutPublier: boolean; bandeau: ReactNode }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'edition' })
  const { t: tc } = useTranslation()
  const { t: te } = useTranslation('entreprise')
  const navigate = useNavigate()
  const { arrondissements } = useDecoupage()
  const [missions, setMissions] = useState<string[]>(modele?.missions ?? [])
  const [competences, setCompetences] = useState<string[]>(modele?.competences ?? [])
  const [diplomesSouhaites, setDiplomesSouhaites] = useState<string[]>(modele?.diplomesSouhaites ?? [])
  const [avantages, setAvantages] = useState<string[]>(modele?.avantages ?? [])
  const [langues, setLangues] = useState<string[]>(modele?.langues ?? ['Français'])
  const [permis, setPermis] = useState<PermisCode[]>(modele?.permis ?? [])
  const [materiel, setMateriel] = useState<string[]>(modele?.materiel ?? [])
  const [erreurLangues, setErreurLangues] = useState(false)
  const proposees = useLanguesEmploi()
  const aujourdhuiISO = jourISO(aujourdhui)

  const schema = useMemo(
    () =>
      z
        .object({
          titre: z.string().trim().min(3, t('erreurs.titre')),
          domaines: z.array(z.string()).min(1, t('erreurs.domaine')),
          filieres: z.array(z.string()),
          postes: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, t('erreurs.postes')),
          contrat: z.string(),
          typeEmploi: z.string(),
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
          experience: z.string(),
          financement: z.string(),
          cout: z.string(),
          coutPar: z.string(),
          dateDebut: z.string(),
          certification: z.string().trim().max(120),
          ageMin: z.string(),
          dateLimite: z.string().refine((v) => !!v && v >= aujourdhuiISO, t('erreurs.dateLimite')),
          lettre: z.boolean(),
          diplomes: z.boolean(),
        })
        .refine((v) => !aUneDuree({ contrat: v.contrat as TypeContrat, typeEmploi: v.typeEmploi as TypeEmploi }) || Number(chiffres(v.dureeMois)) >= 1, { path: ['dureeMois'], message: t('erreurs.duree') })
        // Un apprentissage n'a pas d'expérience demandée ; payant, il a un coût.
        .refine((v) => v.contrat === 'Apprentissage' || !!v.experience, { path: ['experience'], message: t('erreurs.experience') })
        .refine((v) => v.contrat !== 'Apprentissage' || v.financement !== 'payant' || Number(chiffres(v.cout)) >= 1, { path: ['cout'], message: t('erreurs.cout') })
        .refine((v) => !chiffres(v.ageMin) || (Number(chiffres(v.ageMin)) >= 10 && Number(chiffres(v.ageMin)) <= 60), { path: ['ageMin'], message: t('erreurs.ageMin') })
        .refine((v) => !chiffres(v.salaireMin) || !chiffres(v.salaireMax) || Number(chiffres(v.salaireMax)) >= Number(chiffres(v.salaireMin)), { path: ['salaireMax'], message: t('erreurs.salaire') }),
    [t, aujourdhuiISO],
  )
  const lieu = modele ?? lieuSiege
  // Tous les domaines de YIBOLO (pas seulement ceux de l'entreprise), et ceux de l'offre désactivés depuis.
  const actifs = useDomainesActivite()
  const anciens = useCollection('domainesExpertise').filter((d) => modele?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))
  const domaines = [...actifs, ...anciens]
  // Les filières de la nomenclature de l'admin, actives et dans son ordre (et celles de l'offre désactivées depuis).
  const nomenclature = useCollection('nomenclatureFormations')
  const filieres = [...actifsDansLOrdre(nomenclature), ...nomenclature.filter((e) => modele?.filieres?.includes(e.id) && !estActif(e))].filter((e) => e.niveau === 'filiere')
  const { register, handleSubmit, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      titre: modele?.titre ?? '',
      // Par défaut, le premier domaine de l'entreprise ; elle en choisit d'autres parmi tous ceux de YIBOLO.
      domaines: modele?.domaines ?? domainesEntreprise.slice(0, 1),
      filieres: modele?.filieres ?? [],
      postes: String(modele?.postes ?? 1),
      contrat: modele?.contrat ?? 'Emploi',
      // Un emploi est en CDI par défaut (image du client).
      typeEmploi: modele?.typeEmploi ?? 'CDI',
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
      financement: modele?.financement ?? 'payant',
      cout: modele?.cout ? String(modele.cout) : '',
      coutPar: modele?.coutPar ?? 'formation',
      dateDebut: modele?.dateDebut ?? '',
      certification: modele?.certification ?? '',
      ageMin: modele?.ageMin ? String(modele.ageMin) : '',
      // Une offre modifiée garde sa date ; une nouvelle (ou une copie) reste ouverte 30 jours.
      dateLimite: offre?.dateLimite ?? jourISO(addDays(aujourdhui, JOURS_PAR_DEFAUT)),
      lettre: modele?.lettre ?? true,
      diplomes: modele?.diplomes ?? false,
    },
  })
  const e = formState.errors
  const contrat = watch('contrat') as TypeContrat
  const apprenti = contrat === 'Apprentissage'
  const typeEmploi = watch('typeEmploi') as TypeEmploi
  const avecDuree = aUneDuree({ contrat, typeEmploi })
  const financement = watch('financement') as FinancementApprentissage
  // Les langues : le français et l'anglais pour une offre ; toutes celles de l'admin pour un apprentissage (et celles déjà choisies, même désactivées depuis).
  const permises = apprenti ? proposees : proposees.filter((l) => LANGUES_OFFICIELLES.includes(l))
  const LANGUES = [...permises, ...langues.filter((l) => !permises.includes(l) && (apprenti || LANGUES_OFFICIELLES.includes(l)))]
  const valeurLieu: Lieu = { region: watch('region'), departement: watch('departement'), arrondissement: watch('arrondissement'), quartier: watch('quartier') }
  const valider = formState.isSubmitted
  // Une offre modifiée : « Enregistrer » reste gris tant que rien n'a changé (une nouvelle se publie toujours).
  const saisie = { ...watch(), missions, competences, diplomesSouhaites, avantages, langues, permis, materiel }
  const [depart] = useState(saisie)
  const change = aChange(saisie, depart)
  const modifie = !offre || change

  const enregistrer = handleSubmit(async (v) => {
    if (!peutPublier) return void toast.warning(te('validation.publicationBloquee'))
    // Une offre qui n'est pas un apprentissage ne garde que le français et l'anglais.
    const languesOffre = v.contrat === 'Apprentissage' ? langues : langues.filter((l) => LANGUES_OFFICIELLES.includes(l))
    if (!languesOffre.length) return setErreurLangues(true)
    const apprentissage = v.contrat === 'Apprentissage'
    const champs: Omit<Offre, 'id' | 'le'> = {
      entrepriseId,
      titre: v.titre.trim(),
      domaines: v.domaines,
      filieres: v.filieres.length ? v.filieres : undefined,
      postes: Number(v.postes),
      contrat: v.contrat as TypeContrat,
      typeEmploi: v.contrat === 'Emploi' ? (v.typeEmploi as TypeEmploi) : undefined,
      dureeMois: aUneDuree({ contrat: v.contrat as TypeContrat, typeEmploi: v.typeEmploi as TypeEmploi }) ? Number(chiffres(v.dureeMois)) : undefined,
      mode: v.mode as ModeTravail,
      region: v.region,
      departement: v.departement,
      arrondissement: v.arrondissement,
      ville: villeDuLieu(v, arrondissements),
      quartier: v.quartier.trim() || undefined,
      // Un apprentissage n'a pas de salaire : il est payant ou gratuit.
      salaireMin: !apprentissage && chiffres(v.salaireMin) ? Number(chiffres(v.salaireMin)) : undefined,
      salaireMax: !apprentissage && chiffres(v.salaireMax) ? Number(chiffres(v.salaireMax)) : undefined,
      description: v.description.trim(),
      missions,
      niveau: v.niveau as NiveauEtudes,
      experience: (apprentissage ? 'debutant' : v.experience) as ExperienceDemandee,
      competences,
      diplomesSouhaites,
      langues: languesOffre,
      permis,
      avantages,
      dateLimite: v.dateLimite,
      financement: apprentissage ? (v.financement as FinancementApprentissage) : undefined,
      cout: apprentissage && v.financement === 'payant' ? Number(chiffres(v.cout)) : undefined,
      coutPar: apprentissage && v.financement === 'payant' ? (v.coutPar as 'formation' | 'mois') : undefined,
      dateDebut: apprentissage ? v.dateDebut || undefined : undefined,
      certification: apprentissage ? v.certification.trim() || undefined : undefined,
      ageMin: apprentissage && chiffres(v.ageMin) ? Number(chiffres(v.ageMin)) : undefined,
      materiel: apprentissage && materiel.length ? materiel : undefined,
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
        {/* Le type d'offre d'abord, en cartes, comme sur les images du client : Emploi, Stage, Contrat d'apprentissage. */}
        <CartePro titre={t('typeQuestion')}>
          <RadioGroup value={contrat} onValueChange={(v) => setValue('contrat', v as TypeContrat, { shouldValidate: valider })} aria-label={t('contrat')} className="grid gap-3 lg:grid-cols-3">
            {CONTRATS.map((c) => {
              const Icone = ICONE_CONTRAT[c]
              return (
                <RadioGroupCard key={c} value={c} className="items-start lg:flex-col lg:gap-2.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground">
                    <Icone className="size-[22px]" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <b className="text-base">{tc(`emploi.contrats.${c}`)}</b>
                    <span className="text-meta text-muted-foreground">{t(`types.${c}`)}</span>
                  </span>
                </RadioGroupCard>
              )
            })}
          </RadioGroup>
        </CartePro>
        <CartePro titre={t('poste')}>
          <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Champ id="o-titre" label={t('intitule')} requis erreur={e.titre?.message}>
              <Input id="o-titre" placeholder={t('intituleExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
            </Champ>
            <Champ id="o-postes" label={apprenti ? t('places') : t('postes')} erreur={e.postes?.message}>
              <Input id="o-postes" inputMode="numeric" aria-invalid={!!e.postes || undefined} {...register('postes')} />
            </Champ>
          </div>
          <Champ id="o-domaines" label={t('domaine')} requis aide={e.domaines ? undefined : t('domaineAide')} erreur={e.domaines?.message} className="lg:max-w-[50%]">
            <ListeMultiple id="o-domaines" valeurs={watch('domaines')} onChange={(v) => setValue('domaines', v, { shouldValidate: valider })} placeholder={t('choisirDomaine')} invalide={!!e.domaines} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
          </Champ>
          {/* Les filières de formation qui mènent au poste (le filtre « Filières » des offres) ; facultatives. */}
          <Champ id="o-filieres" label={t('filieres')} facultatif aide={t('filieresAide')} className="lg:max-w-[50%]">
            <ListeMultiple id="o-filieres" valeurs={watch('filieres')} onChange={(v) => setValue('filieres', v)} placeholder={t('choisirFilieres')} options={filieres.map((f) => ({ value: f.id, label: f.nom }))} />
          </Champ>
          {/* Un emploi : son contrat (« Type de contrat / d’emploi », CDI par défaut) ; un CDD a sa durée. */}
          {contrat === 'Emploi' && (
            <Champ id="o-type-emploi" label={t('typeEmploi')} requis className="lg:max-w-[50%]">
              <ListeDeroulante id="o-type-emploi" valeur={typeEmploi} onChange={(v) => v && setValue('typeEmploi', v, { shouldValidate: valider })} options={TYPES_EMPLOI.map((x) => ({ value: x, label: tc(`emploi.typesEmploi.${x}`) }))} />
            </Champ>
          )}
          {avecDuree && (
            <Champ id="o-duree" label={contrat === 'Emploi' ? t('dureeCdd') : t('duree')} requis erreur={e.dureeMois?.message} className="max-w-[240px]">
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
            titre={apprenti ? t('lieuApprentissage') : t('lieu')}
            aide={t('lieuAide')}
            valeur={valeurLieu}
            onChange={(l) => {
              for (const k of LIEU) setValue(k, l[k], { shouldValidate: valider })
            }}
            erreurs={{ region: e.region?.message, departement: e.departement?.message, arrondissement: e.arrondissement?.message }}
          />
          {apprenti && (
            <>
              <Champ id="o-financement" label={t('financement')} requis aide={t('financementAide')}>
                <ToggleGroup id="o-financement" type="single" variant="outline" value={financement} onValueChange={(v) => v && setValue('financement', v, { shouldValidate: valider })} aria-label={t('financement')} className="flex-wrap">
                  {FINANCEMENTS.map((f) => (
                    <ToggleGroupItem key={f} value={f}>
                      {tc(`emploi.financements.${f}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Champ>
              {financement === 'payant' && (
                <Champ id="o-cout" label={t('cout')} requis erreur={e.cout?.message}>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Input id="o-cout" inputMode="numeric" placeholder={t('coutExemple')} aria-invalid={!!e.cout || undefined} className="w-[200px] max-sm:flex-1" {...register('cout')} />
                    <b className="text-sm">{t('fcfa')}</b>
                    <ToggleGroup type="single" variant="outline" value={watch('coutPar')} onValueChange={(v) => v && setValue('coutPar', v)} aria-label={t('coutParAria')} className="flex-wrap">
                      <ToggleGroupItem value="formation">{t('coutPar.formation')}</ToggleGroupItem>
                      <ToggleGroupItem value="mois">{t('coutPar.mois')}</ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                </Champ>
              )}
            </>
          )}
          {!apprenti && (
            <Champ id="o-salaire-min" label={t('salaire')} facultatif aide={t('salaireAide')} erreur={e.salaireMax?.message}>
              <div className="flex flex-wrap items-center gap-2.5">
                <Input id="o-salaire-min" inputMode="numeric" aria-label={t('salaireDe')} placeholder={t('salaireDe')} className="w-[200px] max-sm:flex-1" {...register('salaireMin')} />
                <span className="text-sm text-muted-foreground">{t('salaireA')}</span>
                <Input inputMode="numeric" aria-label={t('salaireA')} placeholder={t('salaireA')} aria-invalid={!!e.salaireMax || undefined} className="w-[200px] max-sm:flex-1" {...register('salaireMax')} />
                <b className="text-sm">{t('fcfa')}</b>
              </div>
            </Champ>
          )}
          {apprenti && (
            <Champ id="o-debut" label={t('dateDebut')} facultatif className="max-w-[320px]">
              <Input id="o-debut" type="date" {...register('dateDebut')} />
            </Champ>
          )}
        </CartePro>
        <CartePro titre={t('description')}>
          <Champ id="o-description" label={apprenti ? t('descriptionApprentissage') : t('descriptionPoste')} requis erreur={e.description?.message}>
            <Textarea id="o-description" className="h-[140px]" placeholder={apprenti ? t('descriptionApprentissageExemple') : t('descriptionExemple')} aria-invalid={!!e.description || undefined} {...register('description')} />
          </Champ>
          {apprenti ? (
            <Champ id="o-missions" label={t('apprendre')}>
              <ListeLibre id="o-missions" valeurs={missions} onChange={setMissions} textes={{ aria: (n) => t('apprendreItem', { n }), retirer: (n) => t('retirerApprendre', { n }), ajouter: t('ajouter'), exemple: t('apprendreExemple') }} />
            </Champ>
          ) : (
            <Champ id="o-missions" label={t('missions')}>
              <ListeLibre id="o-missions" valeurs={missions} onChange={setMissions} textes={{ aria: (n) => t('mission', { n }), retirer: (n) => t('retirerMission', { n }), ajouter: t('ajouter'), exemple: t('missionExemple') }} />
            </Champ>
          )}
          {apprenti && (
            <Champ id="o-certification" label={t('certification')} facultatif erreur={e.certification?.message}>
              <Input id="o-certification" maxLength={120} placeholder={t('certificationExemple')} {...register('certification')} />
            </Champ>
          )}
          <Champ id="o-avantages" label={t('avantages')} facultatif aide={t('avantagesAide')}>
            <ListeLibre id="o-avantages" valeurs={avantages} onChange={setAvantages} maxLength={80} textes={{ aria: (n) => t('avantage', { n }), retirer: (n) => t('retirerAvantage', { n }), ajouter: t('ajouter'), exemple: t('avantageExemple') }} />
          </Champ>
        </CartePro>
        <CartePro titre={t('profil')}>
          <div className="grid items-start gap-3.5 lg:grid-cols-2">
            <Champ id="o-niveau" label={t('niveau')} requis erreur={e.niveau?.message}>
              <ListeDeroulante id="o-niveau" valeur={watch('niveau')} onChange={(v) => setValue('niveau', v, { shouldValidate: valider })} placeholder={t('choisirNiveau')} invalide={!!e.niveau} options={NIVEAUX_ETUDES.map((n) => ({ value: n, label: tc(`emploi.niveaux.${n}`) }))} />
            </Champ>
            {apprenti ? (
              <Champ id="o-age" label={t('ageMin')} facultatif erreur={e.ageMin?.message}>
                <div className="flex items-center gap-2.5">
                  <Input id="o-age" inputMode="numeric" placeholder={t('ageMinExemple')} aria-invalid={!!e.ageMin || undefined} className="w-[120px]" {...register('ageMin')} />
                  <span className="text-sm text-muted-foreground">{t('ans')}</span>
                </div>
              </Champ>
            ) : (
              <Champ id="o-experience" label={t('experience')} requis erreur={e.experience?.message}>
                <ListeDeroulante id="o-experience" valeur={watch('experience')} onChange={(v) => setValue('experience', v, { shouldValidate: valider })} placeholder={t('choisirExperience')} invalide={!!e.experience} options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))} />
              </Champ>
            )}
          </div>
          <Champ id="o-competences" label={t('competences')}>
            <ListeLibre id="o-competences" valeurs={competences} onChange={setCompetences} maxLength={60} textes={{ aria: (n) => t('competence', { n }), retirer: (n) => t('retirerCompetence', { n }), ajouter: t('ajouter'), exemple: t('competenceExemple') }} />
          </Champ>
          <Champ id="o-langues" label={t('langues')} requis aide={apprenti ? t('languesAideApprentissage') : t('languesAide')} erreur={erreurLangues ? t('erreurs.langues') : undefined}>
            <ToggleGroup
              id="o-langues"
              type="multiple"
              variant="outline"
              value={langues.filter((l) => LANGUES.includes(l))}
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
          {apprenti && (
            <Champ id="o-materiel" label={t('materiel')} facultatif aide={t('materielAide')}>
              <ListeLibre id="o-materiel" valeurs={materiel} onChange={setMateriel} maxLength={80} textes={{ aria: (n) => t('materielItem', { n }), retirer: (n) => t('retirerMateriel', { n }), ajouter: t('ajouter'), exemple: t('materielExemple') }} />
            </Champ>
          )}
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
            <CaseACocher label={`${t('cv')} ${apprenti ? t('cvFacultatifAide') : t('cvAide')}`} checked disabled />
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
