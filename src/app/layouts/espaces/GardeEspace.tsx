import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { estEspace, genreEspace, organisationDe, type GenreEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { PageSpinner } from '@/shared/blocs/Chargement'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import type { Compte } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'
import { useBasculeEspace, useResumeEspace } from './useEspaces'

/**
 * Une page d'un autre espace de la personne (un lien, une notification, une
 * adresse tapée) : on demande d'abord de passer dans cet espace. « Rester
 * ici » ramène à la première page de l'espace actif.
 */
function ProposerBascule({ cible, vers, retour }: { cible: Compte; vers: string; retour: string }) {
  const { t } = useTranslation('layout')
  const navigate = useNavigate()
  const basculer = useBasculeEspace()
  const { nom } = useResumeEspace()(cible)
  // « Passer à … » ferme aussi la fenêtre : on ne repart alors pas vers l'espace actif.
  const passe = useRef(false)
  return (
    <>
      <PageSpinner />
      <AlertDialog open onOpenChange={(o) => !o && !passe.current && void navigate({ href: retour, replace: true })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('espaces.proposer.titre', { nom })}</AlertDialogTitle>
            <AlertDialogDescription>{t('espaces.proposer.texte', { nom })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('espaces.proposer.rester')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                passe.current = true
                void basculer(cible, vers)
              }}
            >{t('espaces.proposer.passer')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/**
 * La garde d'un espace de gestion (école, entreprise, consultant) : on y
 * entre quand c'est l'espace actif. Si la personne a un espace de ce genre,
 * elle peut y passer ; sinon elle retourne à sa première page (un visiteur, à la connexion).
 */
export function GardeEspace({ genre, children }: { genre: GenreEspace; children: ReactNode }) {
  const { account, pret, compteId, espaces } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const attente = Boolean(compteId) && !pret
  const dedans = !!account && estEspace(account) && genreEspace(account) === genre && !!organisationDe(account)
  const cible = dedans ? undefined : espaces.find((e) => genreEspace(e) === genre && organisationDe(e))
  // Pendant le départ vers la connexion (« Se déconnecter »), l'adresse est déjà « /connexion » : on ne relance rien.
  const enRoute = pathname.startsWith(ROUTES.signIn)
  const vers = attente || dedans || cible || enRoute ? null : !account ? ROUTES.signInVers(pathname + searchStr) : account.home
  // Une seule navigation par adresse (le composant <Navigate> la relancerait à chaque rendu).
  useEffect(() => {
    if (vers) void navigate({ href: vers, replace: true })
  }, [vers, navigate])
  if (attente || vers || (enRoute && !dedans)) return <PageSpinner />
  if (cible && account) return <ProposerBascule cible={cible} vers={pathname + searchStr} retour={account.home} />
  return children
}
