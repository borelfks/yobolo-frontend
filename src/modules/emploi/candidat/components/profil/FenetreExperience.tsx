import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { newId } from '@/data'
import { useVillesDuDecoupage } from '@/data/hooks'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { CaseACocher, Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { ChampJustificatif } from '@/modules/emploi/candidat/components/profil/ParcoursProfil'
import { joindreFichier } from '@/shared/utils/fichiers'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { ExperiencePro, JustificatifPro } from '@/shared/types'
import { CONTRATS } from '@/shared/utils/emploi'

/**
 * « Ajouter une expérience » (Mon profil › Parcours) : poste, entreprise,
 * ville, type, début et fin (mois), « J’occupe toujours ce poste »,
 * les principales tâches réalisées (obligatoires, image du client) et la preuve
 * d'expérience, jointe ici même (facultative, 2026-12-30). « Modifier » ouvre la
 * même fenêtre, remplie, avec « Retirer ». La page ne la monte que pendant qu'elle est ouverte.
 */
export function FenetreExperience({ experience, justificatif, ouverte, onFermer, onEnregistrer, onRetirer }: { experience?: ExperiencePro; /** Celui déjà joint à cette expérience. */ justificatif?: JustificatifPro; ouverte: boolean; onFermer: () => void; onEnregistrer: (x: ExperiencePro, justificatif?: JustificatifPro) => Promise<void>; onRetirer: (id: string) => Promise<void> }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.experience' })
  const { t: tc } = useTranslation()
  // Une ville choisie seule : celles du découpage géographique, rangées par région, avec une recherche.
  const villes = useVillesDuDecoupage()
  const schema = useMemo(
    () =>
      z
        .object({
          poste: z.string().trim().min(1, t('erreurs.poste')),
          entreprise: z.string().trim().min(1, t('erreurs.entreprise')),
          ville: z.string().min(1, t('erreurs.ville')),
          contrat: z.string(),
          debut: z.string().min(1, t('erreurs.debut')),
          fin: z.string(),
          enCours: z.boolean(),
          description: z.string().trim().min(1, t('erreurs.taches')),
        })
        .refine((v) => v.enCours || !!v.fin, { path: ['fin'], message: t('erreurs.fin') })
        .refine((v) => v.enCours || !v.fin || !v.debut || v.fin >= v.debut, { path: ['fin'], message: t('erreurs.finAvant') }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  const { register, handleSubmit, watch, setValue, formState } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: {
      poste: experience?.poste ?? '',
      entreprise: experience?.entreprise ?? '',
      ville: experience?.ville ?? '',
      contrat: experience?.contrat ?? '',
      debut: experience?.debut ?? '',
      fin: experience?.fin ?? '',
      enCours: !!experience && !experience.fin,
      description: experience?.description ?? '',
    },
  })
  const e = formState.errors
  const enCours = watch('enCours')
  const [fichier, setFichier] = useState<File>()

  const enregistrer = async (v: Valeurs) => {
    try {
      const id = experience?.id ?? newId('exp')
      // La preuve d'expérience choisie est enregistrée tout de suite, rattachée à l'expérience.
      const joint = fichier ? await joindreFichier(fichier) : undefined
      const j: JustificatifPro | undefined = joint && fichier ? { id: newId('just'), categorie: 'experience', fichierId: joint.id, nom: fichier.name, taille: fichier.size, pour: id } : undefined
      await onEnregistrer({
        id,
        poste: v.poste.trim(),
        entreprise: v.entreprise.trim(),
        ville: v.ville,
        contrat: CONTRATS.find((c) => c === v.contrat),
        debut: v.debut,
        fin: v.enCours ? undefined : v.fin,
        description: v.description.trim() || undefined,
      }, j)
      toast.success(experience ? t('modifiee') : t('ajoutee'))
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
      titre={experience ? t('titreModifier') : t('titreAjouter')}
      sousTitre={t('sous')}
      pied={
        <>
          {experience && (
            <Button
              variant="destructive"
              className="sm:mr-auto"
              onClick={() =>
                void onRetirer(experience.id).then(() => {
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
          <Button loading={formState.isSubmitting} onClick={() => void handleSubmit(enregistrer)()}>
            {experience ? t('enregistrer') : t('ajouter')}
          </Button>
        </>
      }
    >
      <Champ id="exp-poste" label={t('poste')} erreur={e.poste?.message}>
        <Input id="exp-poste" placeholder={t('posteExemple')} aria-invalid={!!e.poste || undefined} {...register('poste')} />
      </Champ>
      <Champ id="exp-entreprise" label={t('entreprise')} erreur={e.entreprise?.message}>
        <Input id="exp-entreprise" placeholder={t('entrepriseExemple')} aria-invalid={!!e.entreprise || undefined} {...register('entreprise')} />
      </Champ>
      <div className="grid gap-3 sm:grid-cols-2">
        <Champ id="exp-ville" label={t('ville')} erreur={e.ville?.message}>
          <ListeDeroulante
            id="exp-ville"
            valeur={watch('ville')}
            onChange={(v) => setValue('ville', v, { shouldValidate: formState.isSubmitted })}
            placeholder={t('villeChoisir')}
            invalide={!!e.ville}
            recherche={t('villeRecherche')}
            options={experience?.ville && !villes.some((v) => v.value === experience.ville) ? [{ value: experience.ville, label: experience.ville, groupe: '' }, ...villes] : villes}
          />
        </Champ>
        <Champ id="exp-contrat" label={t('contrat')} facultatif>
          <ListeDeroulante id="exp-contrat" valeur={watch('contrat')} onChange={(v) => setValue('contrat', v)} placeholder={t('contratChoisir')} options={CONTRATS.map((c) => ({ value: c, label: tc(`emploi.contrats.${c}`) }))} />
        </Champ>
        <Champ id="exp-debut" label={t('debut')} erreur={e.debut?.message}>
          <Input id="exp-debut" type="month" aria-invalid={!!e.debut || undefined} {...register('debut')} />
        </Champ>
        <Champ id="exp-fin" label={t('fin')} erreur={e.fin?.message}>
          <Input id="exp-fin" type="month" disabled={enCours} aria-invalid={!!e.fin || undefined} {...register('fin')} />
        </Champ>
      </div>
      <CaseACocher label={t('enCours')} checked={enCours} onCheckedChange={(v) => setValue('enCours', v === true, { shouldValidate: formState.isSubmitted })} />
      <Champ id="exp-description" label={t('taches')} requis erreur={e.description?.message}>
        <Textarea id="exp-description" rows={3} maxLength={600} placeholder={t('descriptionExemple')} aria-invalid={!!e.description || undefined} {...register('description')} />
      </Champ>
      <ChampJustificatif titre={t('justificatif')} existant={justificatif} fichier={fichier} onFichier={setFichier} />
    </Fenetre>
  )
}
