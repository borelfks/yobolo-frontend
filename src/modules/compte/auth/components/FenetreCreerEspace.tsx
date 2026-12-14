import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChoixGenreEspace } from '@/modules/compte/auth/components/ChoixInscription'
import type { GenreEspace } from '@/modules/compte/auth/espaces'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Button } from '@/shared/shadcn/button'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Créer un espace » depuis le menu du compte (la fenêtre « Créer une
 * entreprise » de yibolo-client) : le type d'espace, parmi ceux que la
 * personne n'a pas encore, puis son formulaire.
 */
export function FenetreCreerEspace({ ouverte, onFermer, genres }: { ouverte: boolean; onFermer: () => void; genres: GenreEspace[] }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  const navigate = useNavigate()
  const [choisi, setChoisi] = useState<GenreEspace | null>(null)
  const genre = choisi && genres.includes(choisi) ? choisi : genres[0]
  if (!genre) return null
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={t('titres.genre.titre')}
      sousTitre={t('titres.genre.texte')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('fenetre.annuler')}
          </Button>
          <Button
            onClick={() => {
              onFermer()
              void navigate({ href: ROUTES.creerEspace(genre) })
            }}
          >
            {t('continue')}
          </Button>
        </>
      }
    >
      <ChoixGenreEspace genres={genres} valeur={genre} onChange={setChoisi} />
    </Fenetre>
  )
}
