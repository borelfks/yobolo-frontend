import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { newId } from '@/data'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { ProjetPro } from '@/shared/types'
import { TYPES_PROJET } from '@/shared/utils/emploi'

/**
 * « Ajouter un projet » (onglet « Parcours et langues », image du client,
 * 2026-12-30) : un projet, une activité associative ou une réalisation
 * concrète ; son titre, son genre, une description facultative. « ⋮ » d'une
 * carte rouvre la fenêtre, remplie, avec « Retirer ».
 */
export function FenetreProjet({ projet, onFermer, onEnregistrer, onRetirer }: { projet?: ProjetPro; onFermer: () => void; onEnregistrer: (p: ProjetPro) => void; onRetirer: (id: string) => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.projet' })
  const { t: tc } = useTranslation()
  const schema = useMemo(() => z.object({ titre: z.string().trim().min(1, t('erreurs.titre')), type: z.string().min(1), description: z.string() }), [t])
  type Valeurs = z.infer<typeof schema>
  const { register, handleSubmit, watch, setValue, formState } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { titre: projet?.titre ?? '', type: projet?.type ?? 'projet', description: projet?.description ?? '' },
  })
  const e = formState.errors
  const enregistrer = (v: Valeurs) => {
    onEnregistrer({ id: projet?.id ?? newId('projet'), titre: v.titre.trim(), type: TYPES_PROJET.find((x) => x === v.type) ?? 'projet', description: v.description.trim() || undefined })
    toast.success(projet ? t('modifie') : t('ajoute'))
    onFermer()
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={projet ? t('titreModifier') : t('titreAjouter')}
      sousTitre={t('sous')}
      pied={
        <>
          {projet && (
            <Button
              variant="destructive"
              className="sm:mr-auto"
              onClick={() => {
                onRetirer(projet.id)
                toast(t('retire'))
                onFermer()
              }}
            >
              {t('retirer')}
            </Button>
          )}
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button onClick={() => void handleSubmit(enregistrer)()}>{projet ? t('enregistrer') : t('ajouter')}</Button>
        </>
      }
    >
      <Champ id="projet-titre" label={t('titre')} requis erreur={e.titre?.message}>
        <Input id="projet-titre" placeholder={t('titreExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
      </Champ>
      <Champ id="projet-type" label={t('type')} requis>
        <ListeDeroulante id="projet-type" valeur={watch('type')} onChange={(v) => setValue('type', v)} options={TYPES_PROJET.map((x) => ({ value: x, label: tc(`emploi.typesProjet.${x}`) }))} />
      </Champ>
      <Champ id="projet-description" label={t('description')} facultatif>
        <Textarea id="projet-description" rows={3} maxLength={500} placeholder={t('descriptionExemple')} {...register('description')} />
      </Champ>
    </Fenetre>
  )
}
