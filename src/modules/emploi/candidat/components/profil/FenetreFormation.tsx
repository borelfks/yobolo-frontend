import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { getYear } from 'date-fns'
import { newId } from '@/data'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { ChampJustificatif } from '@/modules/emploi/candidat/components/profil/ParcoursProfil'
import { joindreFichier } from '@/shared/utils/fichiers'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { DiplomePro, JustificatifPro, NiveauEtudes } from '@/shared/types'
import { NIVEAUX_ETUDES } from '@/shared/utils/emploi'

const TYPES = ['diplome', 'certification'] as const
/** Les années proposées : de cette année à 1970. */
const annees = () => Array.from({ length: getYear(new Date()) - 1969 }, (_, i) => String(getYear(new Date()) - i))

/**
 * « Ajouter une formation » (Mon profil › Parcours) : type (diplôme ou
 * certification), intitulé, établissement, niveau (pour un diplôme), année.
 * Son justificatif (le diplôme, le certificat) se joint ici même, en l'ajoutant
 * (image du client, 2026-12-30) ; vu seulement par YIBOLO. « Modifier » ouvre
 * la même fenêtre, remplie, avec « Retirer ».
 */
export function FenetreFormation({ diplome, justificatif, ouverte, onFermer, onEnregistrer, onRetirer }: { diplome?: DiplomePro; /** Celui déjà joint à cette formation. */ justificatif?: JustificatifPro; ouverte: boolean; onFermer: () => void; onEnregistrer: (d: DiplomePro, justificatif?: JustificatifPro) => Promise<void>; /** Absent : pas de « Retirer » (« Supprimer » est dans le menu de la carte). */ onRetirer?: (id: string) => Promise<void> }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.formation' })
  const { t: tc } = useTranslation()
  const schema = useMemo(
    () =>
      z.object({
        type: z.enum(TYPES),
        intitule: z.string().trim().min(1, t('erreurs.intitule')),
        etablissement: z.string().trim().min(1, t('erreurs.etablissement')),
        niveau: z.string(),
        annee: z.string().min(1, t('erreurs.annee')),
      }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  const { register, handleSubmit, watch, setValue, formState } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { type: diplome?.type ?? 'diplome', intitule: diplome?.intitule ?? '', etablissement: diplome?.etablissement ?? '', niveau: diplome?.niveau ?? '', annee: diplome?.annee ?? '' },
  })
  const e = formState.errors
  const [fichier, setFichier] = useState<File>()
  const [erreurPiece, setErreurPiece] = useState<string>()

  const enregistrer = async (v: Valeurs) => {
    // Le justificatif est obligatoire (demande du 2026-12-30) : celui déjà joint suffit.
    if (!fichier && !justificatif) {
      setErreurPiece(t('erreurs.justificatif'))
      return
    }
    try {
      const id = diplome?.id ?? newId('dip')
      // Le justificatif choisi est enregistré tout de suite (table `fichiers`), rattaché à la formation.
      const joint = fichier ? await joindreFichier(fichier) : undefined
      const j: JustificatifPro | undefined = joint && fichier ? { id: newId('just'), categorie: v.type === 'certification' ? 'certificat' : 'diplome', fichierId: joint.id, nom: fichier.name, taille: fichier.size, pour: id } : undefined
      await onEnregistrer({
        ...diplome,
        id,
        type: v.type,
        intitule: v.intitule.trim(),
        etablissement: v.etablissement.trim(),
        niveau: v.type === 'diplome' ? NIVEAUX_ETUDES.find((n) => n === v.niveau) : undefined,
        annee: v.annee,
      }, j)
      toast.success(diplome ? t('modifiee') : t('ajoutee'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={diplome ? t('titreModifier') : t('titreAjouter')}
      sousTitre={t('sous')}
      pied={
        <>
          {diplome && onRetirer && (
            <Button
              variant="destructive"
              className="sm:mr-auto"
              onClick={() =>
                void onRetirer(diplome.id).then(() => {
                  toast(t('retiree'))
                  onFermer()
                })
              }
            >
              {t('retirer')}
            </Button>
          )}
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={formState.isSubmitting} onClick={() => void handleSubmit(enregistrer, () => !fichier && !justificatif && setErreurPiece(t('erreurs.justificatif')))()}>
            {diplome ? t('enregistrer') : t('ajouter')}
          </Button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('type')}</legend>
        <ToggleGroup type="single" variant="outline" value={watch('type')} onValueChange={(v) => v && setValue('type', TYPES.find((x) => x === v) ?? 'diplome')}>
          {TYPES.map((x) => (
            <ToggleGroupItem key={x} value={x}>
              {tc(`emploi.typesDiplome.${x}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <Champ id="form-intitule" label={t('intitule')} erreur={e.intitule?.message}>
        <Input id="form-intitule" placeholder={t('intituleExemple')} aria-invalid={!!e.intitule || undefined} {...register('intitule')} />
      </Champ>
      <Champ id="form-etablissement" label={t('etablissement')} erreur={e.etablissement?.message}>
        <Input id="form-etablissement" placeholder={t('etablissementExemple')} aria-invalid={!!e.etablissement || undefined} {...register('etablissement')} />
      </Champ>
      <div className="grid gap-3 sm:grid-cols-2">
        {watch('type') === 'diplome' && (
          <Champ id="form-niveau" label={t('niveau')} facultatif>
            <ListeDeroulante id="form-niveau" valeur={watch('niveau')} onChange={(v) => setValue('niveau', v)} placeholder={t('niveauChoisir')} options={NIVEAUX_ETUDES.map((n: NiveauEtudes) => ({ value: n, label: tc(`emploi.niveaux.${n}`) }))} />
          </Champ>
        )}
        <Champ id="form-annee" label={t('annee')} erreur={e.annee?.message}>
          <ListeDeroulante id="form-annee" valeur={watch('annee')} onChange={(v) => setValue('annee', v, { shouldValidate: formState.isSubmitted })} placeholder={t('anneeChoisir')} invalide={!!e.annee} options={annees().map((a) => ({ value: a, label: a }))} />
        </Champ>
      </div>
      <ChampJustificatif titre={watch('type') === 'certification' ? t('justificatifCertificat') : t('justificatifDiplome')} existant={justificatif} fichier={fichier} requis erreur={erreurPiece} onFichier={(f) => {
          setFichier(f)
          if (f) setErreurPiece(undefined)
        }} />
    </Fenetre>
  )
}
