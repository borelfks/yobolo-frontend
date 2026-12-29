import { useEffect } from 'react'
import { useLocation } from '@tanstack/react-router'
import { RouteOutlet } from '@/app/routes/RouteOutlet'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { noterPage } from '@/shared/utils/mesures'
import { Entete } from './Entete'
import { BulleAide } from '@/modules/pages/components/assistance/BulleAide'
import { LandingFooter } from './LandingFooter'
import { LandingHeader } from './LandingHeader'

/**
 * Le cadre des pages publiques et des comptes : barre du haut et page. Un
 * compte connecté n'a pas de pied de page (décision du 2026-12-14 : il prenait
 * de la place pour rien ; « Aide et contact » et « Conditions générales » sont
 * dans le menu du compte). Un visiteur (Aide et contact, Conditions générales)
 * garde la navigation de la landing : son en-tête et son pied de page, dans
 * leur style (`.theme-client` posé sur eux seuls, la page garde ses mesures).
 */
export function PublicLayout() {
  const { account } = useSession()
  // La page affichée : une fiche ouverte ensuite saura d'où vient le visiteur (statistiques).
  const { pathname, search } = useLocation()
  useEffect(() => noterPage(pathname + search), [pathname, search])
  return (
    <div className="app-cadre flex min-h-dvh flex-col bg-background">
      {account ? (
        <Entete />
      ) : (
        <div className="theme-client contents">
          <LandingHeader />
        </div>
      )}
      <main className="cadre-public flex-1">
        <RouteOutlet />
      </main>
      {!account && (
        <div className="theme-client contents">
          <LandingFooter />
        </div>
      )}
      <BulleAide />
    </div>
  )
}
