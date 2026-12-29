import { useTranslation } from 'react-i18next'
import { Navigate } from '@tanstack/react-router'
import { Heart, Scale } from 'lucide-react'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { AstuceFavoris, LigneFavori } from '@/modules/compte/favoris/components/LigneFavori'
import { FILTRES_FAVORIS, useFavorisAffiches, type FiltreFavoris } from '@/modules/compte/favoris/hooks/useFavorisAffiches'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { estEspace, favorisDe } from '@/modules/compte/auth/espaces'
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
 * (`/favoris?type=formations`). Ceux de la personne dans « Mon compte » ;
 * ceux d'une école, d'une entreprise, d'un consultant dans son espace (`FavorisEspace`).
 */
export function Favoris() {
  const { account } = useSession()
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  // Une école, une entreprise, un consultant : « Mes favoris » de son espace (2026-12-28) ; l'équipe YIBOLO n'en a pas.
  if (account.role === 'administrateur') return <Navigate to={account.home} replace />
  if (estEspace(account)) return <Navigate to={favorisDe(account)} replace />
  return (
    <CadreMonCompte page="favoris">
      <ListeAvecChargement adresse={ROUTES.favorites} />
    </CadreMonCompte>
  )
}

/** « Mes favoris » d'une école, d'une entreprise ou d'un consultant : la même liste, dans le cadre de son espace (une page par adresse). */
export function FavorisEspace() {
  const { account } = useSession()
  if (!account) return null
  return <ListeAvecChargement adresse={favorisDe(account)} />
}

/** La liste, avec son squelette pendant le chargement. */
function ListeAvecChargement({ adresse }: { adresse: string }) {
  return (
    <ChargementDonnees
      fallback={
        <SkeletonZone>
          <SkeletonList rows={4} />
        </SkeletonZone>
      }
    >
      <ListeFavoris adresse={adresse} />
    </ChargementDonnees>
  )
}

function ListeFavoris({ adresse }: { adresse: string }) {
  const { t } = useTranslation('favorites')
  const filtres = FILTRES_FAVORIS
  // Un consultant ne compare pas d'autres consultants (il n'en est pas client).
  const peutComparer = useSession().account?.role !== 'consultant'
  const [parametres] = useParametresRecherche()
  const filtre: FiltreFavoris = filtres.find((f) => f === parametres.get('type')) ?? 'tous'
  const { lignes, nombre, toutSupprimer } = useFavorisAffiches()
  const affiches = lignes.filter((l) => filtre === 'tous' || l.genre === filtre)
  // Comparer les consultants gardés (3 au plus, les premiers de la liste).
  const aComparer = !peutComparer ? [] : affiches.flatMap((l) => (l.consultantId ? [l.consultantId] : [])).slice(0, 3)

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
