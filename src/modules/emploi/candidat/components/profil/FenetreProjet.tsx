import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { newId } from '@/data'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { ChampJustificatif } from '@/modules/emploi/candidat/components/profil/ParcoursProfil'
import { joindreFichier } from '@/shared/utils/fichiers'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { JustificatifPro, ProjetPro } from '@/shared/types'

/**
 * « Ajouter un projet » (onglet « Parcours et langues », rubrique
 * « Expériences pratiques et projets », image du client, 2026-12-30) : son
 * titre et une description facultative, sans choix de type. « ⋮ » d'une carte
 * rouvre la fenêtre, remplie, avec « Retirer ».
 */
export function FenetreProjet({ projet, pieceJointe, onFermer, onEnregistrer, onRetirer }: { projet?: ProjetPro; /** Celle déjà jointe à ce projet. */ pieceJointe?: JustificatifPro; onFermer: () => void; onEnregistrer: (p: ProjetPro, piece?: JustificatifPro) => void; /** Absent : pas de « Retirer » (« Supprimer » est dans le menu de la carte). */ onRetirer?: (id: string) => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.projet' })
  const { t: tc } = useTranslation()
  const schema = useMemo(() => z.object({ titre: z.string().trim().min(1, t('erreur')), description: z.string() }), [t])
  type Valeurs = z.infer<typeof schema>
  const { register, handleSubmit, formState } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { titre: projet?.titre ?? '', description: projet?.description ?? '' },
  })
  const e = formState.errors
  // Une pièce jointe facultative (demande du 2026-12-30), enregistrée avec le projet.
  const [fichier, setFichier] = useState<File>()
  const enregistrer = async (v: Valeurs) => {
    const id = projet?.id ?? newId('projet')
    try {
      const joint = fichier ? await joindreFichier(fichier) : undefined
      const piece: JustificatifPro | undefined = joint && fichier ? { id: newId('just'), categorie: 'experience', fichierId: joint.id, nom: fichier.name, taille: fichier.size, pour: id } : undefined
      onEnregistrer({ id, titre: v.titre.trim(), description: v.description.trim() || undefined }, piece)
      toast.success(projet ? t('modifie') : t('ajoute'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={projet ? t('titreModifier') : t('titreAjouter')}
      sousTitre={t('sous')}
      pied={
        <>
          {projet && onRetirer && (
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
      <Champ id="projet-description" label={t('description')} facultatif>
        <Textarea id="projet-description" rows={3} maxLength={500} placeholder={t('descriptionExemple')} {...register('description')} />
      </Champ>
      <ChampJustificatif titre={t('pieceJointe')} existant={pieceJointe} fichier={fichier} onFichier={setFichier} />
    </Fenetre>
  )
}
