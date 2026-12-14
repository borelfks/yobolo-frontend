import { useTranslation } from 'react-i18next'
import { Navigate } from '@tanstack/react-router'
import { Heart, Scale } from 'lucide-react'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { AstuceFavoris, LigneFavori } from '@/modules/compte/favoris/components/LigneFavori'
import { FILTRES_FAVORIS, useFavorisAffiches, type FiltreFavoris } from '@/modules/compte/favoris/hooks/useFavorisAffiches'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CarteCompte, EnTeteCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Mes favoris » (canevas : 1. Tous les favoris, 2. Formations,
 * 3. Établissements, 4. Publications) : le filtre est dans l'adresse
 * (`/favoris?type=formations`). Ceux de la personne, dans son espace personnel.
 */
export function Favoris() {
  const { account } = useSession()
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  // Les favoris sont ceux de la personne, dans son espace personnel (un espace de travail n'en garde pas, décision du 2026-12-14).
  if (account.role !== 'utilisateur') return <Navigate to={account.home} replace />
  return (
    <CadreMonCompte page="favoris">
      <ListeAvecChargement />
    </CadreMonCompte>
  )
}

/** La liste, avec son squelette pendant le chargement. */
function ListeAvecChargement() {
  return (
    <ChargementDonnees
      fallback={
        <SkeletonZone>
          <SkeletonList rows={4} />
        </SkeletonZone>
      }
    >
      <ListeFavoris />
    </ChargementDonnees>
  )
}

function ListeFavoris() {
  const { t } = useTranslation('favorites')
  const filtres = FILTRES_FAVORIS
  // Les filtres restent dans l'adresse de la page.
  const adresse = ROUTES.favorites
  const [parametres] = useParametresRecherche()
  const filtre: FiltreFavoris = filtres.find((f) => f === parametres.get('type')) ?? 'tous'
  const { lignes, nombre, toutSupprimer } = useFavorisAffiches()
  const affiches = lignes.filter((l) => filtre === 'tous' || l.genre === filtre)
  // Comparer les consultants gardés (3 au plus, les premiers de la liste).
  const aComparer = affiches.flatMap((l) => (l.consultantId ? [l.consultantId] : [])).slice(0, 3)

  return (
    <CarteCompte>
      <EnTeteCompte
        titre={t('titre')}
        texte={t('texte')}
        action={
          lignes.length > 0 && (
            <Button variant="link" className="text-destructive" onClick={() => void toutSupprimer()}>
              {t('toutSupprimer')}
            </Button>
          )
        }
      />
      <PucesCompte
        titre={t('filtres.titre')}
        puces={filtres.map((f) => ({
          cle: f,
          vers: f === 'tous' ? adresse : `${adresse}?type=${f}`,
          libelle: t(`filtres.${f}`, { count: nombre(f) }),
          actif: f === filtre,
        }))}
      />
      {aComparer.length >= 2 && (
        <Button asChild variant="secondary" size="md" className="self-start">
          <Lien to={ROUTES.comparer(aComparer)}>
            <Scale aria-hidden /> {t('comparer', { count: aComparer.length })}
          </Lien>
        </Button>
      )}
      {affiches.length > 0 ? (
        <div>
          {affiches.map((l) => (
            <LigneFavori key={l.cle} favori={l} />
          ))}
        </div>
      ) : (
        <EmptyState
          icone={Heart}
          titre={t('vide.titre')}
          texte={t('vide.texte')}
          action={
            <Button asChild>
              <Lien to={ROUTES.schools}>{t('vide.explorer')}</Lien>
            </Button>
          }
          className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
        />
      )}
      <AstuceFavoris />
    </CarteCompte>
  )
}
