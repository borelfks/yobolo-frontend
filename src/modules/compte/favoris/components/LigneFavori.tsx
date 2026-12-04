import { useTranslation } from 'react-i18next'
import type { FavoriAffiche } from '@/modules/compte/favoris/hooks/useFavorisAffiches'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { AstuceCompte, LigneCompte } from '@/shared/blocs/CadreCompte'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'

/**
 * Un favori (canevas « Mes favoris ») : vignette, badges (genre, dossier,
 * « Établissement vérifié »), titre, deux lignes d'appoint, puis « Voir les
 * détails » (ou « Voir l’établissement », « Voir l’offre », « Lire ») et « Retirer des favoris ».
 */
export function LigneFavori({ favori }: { favori: FavoriAffiche }) {
  const { t } = useTranslation('favorites')
  return (
    <LigneCompte
      image={
        favori.image ??
        (favori.logo &&
          (favori.logoImage ? (
            <span className="grid size-full place-items-center bg-primary-tint">
              <LogoEcole src={favori.logoImage} nom={favori.logo} className="size-16 rounded-lg" />
            </span>
          ) : (
            <LogoEcole nom={favori.logo} className="size-full text-2xl" />
          )))
      }
      badges={
        <>
          <Badge variant="blue">{favori.badge}</Badge>
          <Badge variant="gray">{favori.dossier}</Badge>
          {favori.verifie && <Badge variant="green">{t('badges.verifie')}</Badge>}
        </>
      }
      titre={favori.titre}
      sous={favori.sous}
      details={favori.details}
      actions={
        <>
          <Button asChild variant="secondary" size="md">
            <Lien to={favori.vers}>{favori.action}</Lien>
          </Button>
          <Button variant="outline" size="md" onClick={favori.retirer}>
            {t('retirer')}
          </Button>
        </>
      }
    />
  )
}

/** L'astuce sous la liste, sur fond bleu pâle. */
export function AstuceFavoris({ ecole = false }: { ecole?: boolean }) {
  const { t } = useTranslation('favorites')
  return <AstuceCompte titre={t('astuce.titre')} texte={ecole ? t('astuce.texteEcole') : t('astuce.texte')} />
}
