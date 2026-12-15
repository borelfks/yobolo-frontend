import type { ComponentType, ReactNode } from 'react'
import { RouteOutlet } from '@/app/routes/RouteOutlet'
import { BulleAide } from '@/modules/pages/components/assistance/BulleAide'
import { CadreLateral } from '@/shared/blocs/MenuLateral'
import { Entete } from './Entete'

/** Le menu d'un espace : `onNavigate` ferme le tiroir (téléphone), `enTete` y pose le bouton « Fermer ». */
export type MenuEspace = ComponentType<{ onNavigate?: () => void; enTete?: ReactNode }>

/**
 * Le cadre d'un espace de gestion (espace pro d'une école, espace entreprise,
 * espace consultant) : la barre du haut, le menu dans une carte de 240 px à
 * gauche, la page à droite, et la bulle d'aide. Sur téléphone, un bouton
 * (`libelleMenu`, avec la rubrique ouverte) ouvre le menu en tiroir
 * (`CadreLateral`, le même que « Mon compte »).
 */
export function CadrePro({ Menu: MenuDeLEspace, libelleMenu, rubrique }: { Menu: MenuEspace; libelleMenu: string; rubrique: string }) {
  return (
    <div className="app-cadre flex min-h-dvh flex-col bg-background">
      <Entete />
      <CadreLateral menu={(p) => <MenuDeLEspace {...p} />} libelleMenu={libelleMenu} rubrique={rubrique}>
        <RouteOutlet />
      </CadreLateral>
      <BulleAide />
    </div>
  )
}
