import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { accueilEspace, estEspace, genreEspace, organisationDe, racineEspace, type GenreEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { SqueletteContenu } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'
import { chargementSansClic, derniereAction } from './historique'
import { useBasculeEspace } from './useEspaces'

/**
 * Ne laisse voir que les pages de l'espace actif (comme `GardeEspaceActif` de
 * yibolo-client). Un retour arrière, un rechargement ou une redirection
 * (l'arrivée après la connexion) sur une page d'un autre espace ramène à
 * l'accueil de l'espace actif, sans rien changer. Seul un lien ouvert
 * volontairement (un clic, une notification, une adresse tapée) propose
 * d'abord de changer d'espace ; « Annuler » ramène à la page d'avant.
 */
export function GardeEspace({ genre, children }: { genre: GenreEspace; children: ReactNode }) {
  const { account, pret, compteId, espaces } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const router = useRouter()
  const { demanderBascule, enCours } = useBasculeEspace()
  const demandee = useRef<string | null>(null)
  const attente = Boolean(compteId) && !pret
  const dedans = !!account && estEspace(account) && genreEspace(account) === genre && !!organisationDe(account)
  const adresse = pathname + searchStr
  // Pendant un départ (« Se déconnecter », retour arrière, « Annuler »), l'adresse a déjà quitté l'espace
  // alors que la garde est encore affichée : elle n'agit que sur les pages de son espace.
  const ici = pathname === racineEspace(genre) || pathname.startsWith(racineEspace(genre) + '/')

  useEffect(() => {
    if (dedans) {
      demandee.current = null
      return
    }
    if (attente || !ici || enCours || demandee.current === adresse) return
    if (!account) return void navigate({ href: ROUTES.signInVers(adresse), replace: true })
    const versActif = () => void navigate({ href: accueilEspace(account), replace: true })
    const cible = espaces.find((e) => genreEspace(e) === genre && organisationDe(e))
    const initial = derniereAction() === null
    const sansClic = initial ? chargementSansClic() : derniereAction() !== 'PUSH'
    if (!cible || sansClic) return versActif()
    demandee.current = adresse
    demanderBascule({ cible, vers: adresse, onAnnuler: initial ? versActif : () => router.history.back() })
  }, [dedans, attente, ici, enCours, adresse, account, espaces, genre, navigate, router, demanderBascule])

  return dedans ? children : <SqueletteContenu />
}
