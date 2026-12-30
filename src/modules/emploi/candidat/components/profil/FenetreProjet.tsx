import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { newId } from '@/data'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { GenreProjet, ProjetPro } from '@/shared/types'

/**
 * « Ajouter une expérience pratique » ou « Ajouter un projet » (onglet
 * « Parcours et langues », deux rubriques à part depuis le 2026-12-30) : son
 * titre et une description facultative. « ⋮ » d'une carte rouvre la fenêtre,
 * remplie, avec « Retirer ».
 */
export function FenetreProjet({ genre, projet, onFermer, onEnregistrer, onRetirer }: { genre: GenreProjet; projet?: ProjetPro; onFermer: () => void; onEnregistrer: (p: ProjetPro) => void; onRetirer: (id: string) => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.projet' })
  const schema = useMemo(() => z.object({ titre: z.string().trim().min(1, t(`${genre}.erreur`)), description: z.string() }), [t, genre])
  type Valeurs = z.infer<typeof schema>
  const { register, handleSubmit, formState } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { titre: projet?.titre ?? '', description: projet?.description ?? '' },
  })
  const e = formState.errors
  const enregistrer = (v: Valeurs) => {
    onEnregistrer({ id: projet?.id ?? newId(genre === 'projet' ? 'projet' : 'pratique'), genre, titre: v.titre.trim(), description: v.description.trim() || undefined })
    toast.success(projet ? t(`${genre}.modifie`) : t(`${genre}.ajoute`))
    onFermer()
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={projet ? t(`${genre}.titreModifier`) : t(`${genre}.titreAjouter`)}
      sousTitre={t(`${genre}.sous`)}
      pied={
        <>
          {projet && (
            <Button
              variant="destructive"
              className="sm:mr-auto"
              onClick={() => {
                onRetirer(projet.id)
                toast(t(`${genre}.retire`))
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
        <Input id="projet-titre" placeholder={t(`${genre}.titreExemple`)} aria-invalid={!!e.titre || undefined} {...register('titre')} />
      </Champ>
      <Champ id="projet-description" label={t('description')} facultatif>
        <Textarea id="projet-description" rows={3} maxLength={500} placeholder={t(`${genre}.descriptionExemple`)} {...register('description')} />
      </Champ>
    </Fenetre>
  )
}
