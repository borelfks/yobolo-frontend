import { useEffect } from 'react'
import { useLocation } from '@tanstack/react-router'
import { RouteOutlet } from '@/app/routes/RouteOutlet'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { noterPage } from '@/shared/utils/mesures'
import { Entete } from './Entete'
import { BulleAide } from '@/modules/pages/components/assistance/BulleAide'
import { LandingFooter } from './LandingFooter'
import { LandingHeader } from './LandingHeader'
import { PiedDePage } from './PiedDePage'

/**
 * Le cadre des pages publiques et des comptes : barre du haut, page, pied de
 * page (canevas). Un visiteur (Aide et contact, Conditions générales) garde la
 * navigation de la landing : son en-tête et son pied de page, dans leur style
 * (`.theme-client` posé sur eux seuls, la page garde ses mesures).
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
      <main className="flex-1">
        <RouteOutlet />
      </main>
      {account ? (
        <PiedDePage />
      ) : (
        <div className="theme-client contents">
          <LandingFooter />
        </div>
      )}
      <BulleAide />
    </div>
  )
}
