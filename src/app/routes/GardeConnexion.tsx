import { useEffect, type ReactNode } from 'react'
import { useLocation, useMatches, useNavigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { SqueletteContenu } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les seules pages du cadre public ouvertes aux visiteurs (décision du
 * 2026-11-30), avec la « page introuvable » ; et « Préparez votre profil
 * candidat », que l'image du client montre à un visiteur (2026-12-28).
 */
const OUVERTES: string[] = [ROUTES.help, ROUTES.terms, ROUTES.preparerProfil]

/**
 * Le cadre public est réservé aux comptes connectés, sauf « Aide et contact »,
 * « Conditions générales » et « Préparez votre profil candidat » : un visiteur qui ouvre une autre page (une carte
 * ou la recherche de la landing, un lien partagé) est mené à la connexion, qui
 * le ramène ensuite à la page demandée.
 */
export function GardeConnexion({ children }: { children: ReactNode }) {
  const { account, pret, compteId } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const introuvable = useMatches({ select: (m) => m.at(-1)?.routeId.endsWith('/$') ?? false })
  // Un compte gardé dans le navigateur : on attend la base avant de décider.
  const attente = !account && Boolean(compteId) && !pret
  // Pendant le départ vers la connexion, l'adresse est déjà « /connexion » : on ne relance rien.
  const enRoute = pathname.startsWith(ROUTES.signIn)
  const vers =
    account?.role === 'administrateur'
      ? ROUTES.admin
      : !account && !attente && !introuvable && !enRoute && !OUVERTES.includes(pathname)
        ? ROUTES.signInVers(pathname + searchStr)
        : null
  // Une seule navigation par adresse (le composant <Navigate> la relancerait à chaque rendu, en boucle).
  useEffect(() => {
    if (vers) void navigate({ href: vers, replace: true })
  }, [vers, navigate])
  if (attente || vers) return <SqueletteContenu />
  return children
}
