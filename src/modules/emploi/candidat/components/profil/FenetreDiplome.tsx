import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { getYear } from 'date-fns'
import { Info } from 'lucide-react'
import { newId } from '@/data'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, Encadre, ListeDeroulante, PieceAJoindre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { DiplomePro, NiveauEtudes } from '@/shared/types'
import { NIVEAUX_ETUDES } from '@/shared/utils/emploi'
import { joindreFichier, tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

const TYPES = ['diplome', 'certification'] as const
/** Les années proposées : de cette année à 1970. */
const annees = () => Array.from({ length: getYear(new Date()) - 1969 }, (_, i) => String(getYear(new Date()) - i))

/**
 * « Ajouter un diplôme / une certification » (canevas) : type, intitulé,
 * établissement, niveau (pour un diplôme), année, document. Le document n'est
 * vu que par YIBOLO. « Modifier » ouvre la même fenêtre, remplie, avec « Retirer ».
 * La page ne la monte que pendant qu'elle est ouverte (formulaire neuf à chaque fois).
 */
export function FenetreDiplome({ diplome, ouverte, onFermer, onEnregistrer, onRetirer }: { diplome?: DiplomePro; ouverte: boolean; onFermer: () => void; onEnregistrer: (d: DiplomePro) => Promise<void>; onRetirer: (id: string) => Promise<void> }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'diplome' })
  const { t: tc } = useTranslation()
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'profil.erreurs' })
  const [fichier, setFichier] = useState<File | null>(null)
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
  const [erreurDocument, setErreurDocument] = useState('')

  const fermer = onFermer
  const enregistrer = async (v: Valeurs) => {
    if (!fichier && !diplome?.fichierId) return setErreurDocument(t('erreurs.document'))
    try {
      const joint = fichier ? await joindreFichier(fichier) : undefined
      const niveau = NIVEAUX_ETUDES.find((n) => n === v.niveau)
      await onEnregistrer({
        id: diplome?.id ?? newId('dip'),
        type: v.type,
        intitule: v.intitule.trim(),
        etablissement: v.etablissement.trim(),
        niveau: v.type === 'diplome' ? niveau : undefined,
        annee: v.annee,
        fichierId: joint?.id ?? diplome?.fichierId,
        fichierNom: joint?.nom ?? diplome?.fichierNom,
      })
      toast.success(diplome ? t('modifie') : t('ajoute'))
      fermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={fermer}
      titre={diplome ? t('titreModifier') : t('titreAjouter')}
      sousTitre={t('sous')}
      pied={
        <>
          {diplome && (
            <Button
              variant="destructive"
              className="sm:mr-auto"
              onClick={() =>
                void onRetirer(diplome.id).then(() => {
                  toast(t('retire'))
                  fermer()
                })
              }
            >
              {t('retirer')}
            </Button>
          )}
          <Button variant="outline" onClick={fermer}>
            {t('annuler')}
          </Button>
          <Button loading={formState.isSubmitting} onClick={() => void handleSubmit(enregistrer)()}>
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
      <Champ id="dip-intitule" label={t('intitule')} erreur={e.intitule?.message}>
        <Input id="dip-intitule" placeholder={t('intituleExemple')} aria-invalid={!!e.intitule || undefined} {...register('intitule')} />
      </Champ>
      <Champ id="dip-etablissement" label={t('etablissement')} erreur={e.etablissement?.message}>
        <Input id="dip-etablissement" placeholder={t('etablissementExemple')} aria-invalid={!!e.etablissement || undefined} {...register('etablissement')} />
      </Champ>
      <div className="grid gap-3 sm:grid-cols-2">
        {watch('type') === 'diplome' && (
          <Champ id="dip-niveau" label={t('niveau')} aide={t('niveauAide')}>
            <ListeDeroulante id="dip-niveau" valeur={watch('niveau')} onChange={(v) => setValue('niveau', v)} placeholder={t('niveauChoisir')} options={NIVEAUX_ETUDES.map((n: NiveauEtudes) => ({ value: n, label: tc(`emploi.niveaux.${n}`) }))} />
          </Champ>
        )}
        <Champ id="dip-annee" label={t('annee')} erreur={e.annee?.message}>
          <ListeDeroulante id="dip-annee" valeur={watch('annee')} onChange={(v) => setValue('annee', v, { shouldValidate: formState.isSubmitted })} placeholder={t('anneeChoisir')} invalide={!!e.annee} options={annees().map((a) => ({ value: a, label: a }))} />
        </Champ>
      </div>
      <PieceAJoindre
        titre={t('document')}
        aide={t('documentAide')}
        nomFichier={fichier ? `${fichier.name} · ${tailleFichier(fichier.size)}` : diplome?.fichierNom}
        erreur={erreurDocument}
        onFichier={(f) => {
          if (f.size > TAILLE_MAX_DOCUMENT) return setErreurDocument(tp('tropLourd'))
          setFichier(f)
          setErreurDocument('')
        }}
      />
      <Encadre ton="info" icone={Info}>
        <b className="block">{t('voientTitre')}</b>
        {t('voientTexte')}
      </Encadre>
    </Fenetre>
  )
}
