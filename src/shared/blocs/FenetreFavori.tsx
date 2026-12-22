import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Building2, Coins, FolderOpen, Heart, MapPin } from 'lucide-react'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { useApercuFavori } from '@/shared/hooks/useApercuFavori'
import { useFavorites } from '@/shared/hooks/useFavorites'
import type { FavoriteKind } from '@/shared/types'
import { CLES_DOSSIERS, DOSSIERS_FAVORIS, dossierParDefaut } from '@/shared/utils/favoris'
import { imageParDefaut } from '@/shared/utils/photos'

/** La phrase sous le titre, selon ce qu'on garde. */
const GENRES = {
  formation: 'formation',
  permis: 'formation',
  formationConsultant: 'formation',
  etablissement: 'etablissement',
  'auto-ecole': 'etablissement',
  offre: 'offre',
  consultant: 'consultant',
} as const

/**
 * « Ajouter aux favoris » (maquette, page 44 ; partout où l'on garde un
 * favori) : l'élément (photo, nom, qui le propose, lieu, prix), « Choisir un
 * dossier (facultatif) » (le dossier de son genre choisi d'avance), puis
 * « Annuler » et « Ajouter aux favoris ». Le contenu n'est lu qu'à
 * l'ouverture (une liste a beaucoup de cœurs).
 */
export function FenetreFavori({ id, kind, ouverte, onFermer }: { id: string; kind: FavoriteKind; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation()
  const { add } = useFavorites()
  const [dossier, setDossier] = useState<string>(dossierParDefaut(kind))
  const fermer = () => {
    setDossier(dossierParDefaut(kind))
    onFermer()
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={fermer}
      titre={t('favorites.fenetre.titre')}
      sousTitre={t(`favorites.fenetre.intro.${GENRES[kind]}`)}
      pied={
        <>
          <Button variant="outline" onClick={fermer}>
            {t('favorites.fenetre.annuler')}
          </Button>
          <Button
            onClick={() => {
              add(id, kind, dossier)
              fermer()
            }}
          >
            <Heart aria-hidden />
            {t('favorites.add')}
          </Button>
        </>
      }
    >
      {ouverte && <ApercuElement id={id} kind={kind} />}
      <Champ id={`favori-dossier-${id}`} label={t('favorites.fenetre.dossier')} facultatif>
        <ListeDeroulante
          id={`favori-dossier-${id}`}
          valeur={dossier}
          onChange={setDossier}
          options={DOSSIERS_FAVORIS.map((d) => ({
            value: d,
            label: t(CLES_DOSSIERS[d]),
            icone: FolderOpen,
          }))}
        />
      </Champ>
    </Fenetre>
  )
}

/** Le résumé de l'élément, dans un encadré bleu pâle (maquette). */
function ApercuElement({ id, kind }: { id: string; kind: FavoriteKind }) {
  const apercu = useApercuFavori(id, kind)
  if (!apercu) return null
  const image = apercu.image ?? apercu.logo ?? imageParDefaut(kind === 'offre' ? 'entreprise' : kind === 'consultant' ? 'personne' : 'ecole')
  return (
    <div className="flex min-w-0 items-center gap-3.5 rounded-lg bg-primary-wash p-3">
      <img src={image} alt="" className={apercu.image ? 'h-20 w-28 shrink-0 rounded-md bg-muted object-cover' : 'size-20 shrink-0 rounded-md bg-card object-contain p-1.5'} />
      <div className="flex min-w-0 flex-col gap-1 text-sm">
        <b className="text-base leading-tight [overflow-wrap:anywhere] text-foreground">{apercu.titre}</b>
        {apercu.qui && (
          <span className="flex items-center gap-1.5 text-foreground-soft">
            <Building2 className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 [overflow-wrap:anywhere]">{apercu.qui}</span>
          </span>
        )}
        {apercu.lieu && (
          <span className="flex items-center gap-1.5 text-foreground-soft">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
            {apercu.lieu}
          </span>
        )}
        {apercu.prix && (
          <span className="flex items-center gap-1.5 font-bold text-primary">
            <Coins className="size-4 shrink-0" aria-hidden />
            {apercu.prix}
          </span>
        )}
      </div>
    </div>
  )
}
