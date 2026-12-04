import { useEffect, type ReactNode } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, Clock, OctagonX } from 'lucide-react'
import { useCollectionWhenReady } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { PageSpinner } from '@/shared/blocs/Chargement'
import { CLE_STATUT_ENTREPRISE } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { CadrePro } from './CadrePro'
import { EnteteMenuPro, NavPro } from './MenuPro'
import { entrepriseNav, rubriqueOuverte } from './navConfig'
import { nomsDesDomaines } from '@/data/hooks'

const ICONES_STATUT = { enAttente: Clock, validee: BadgeCheck, refusee: OctagonX } as const
const COULEURS_STATUT = { enAttente: 'text-warning-strong', validee: 'text-success', refusee: 'text-destructive-hover' } as const

/** Le menu de l'espace entreprise : l'entreprise (logo, nom, domaine et ville, statut de validation), puis les rubriques. */
function MenuEntreprise({ onNavigate, enTete }: { onNavigate?: () => void; enTete?: ReactNode }) {
  const { t } = useTranslation('layout')
  const { account } = useSession()
  const entreprise = useCollectionWhenReady('entreprises')?.find((e) => e.id === account?.entrepriseId)
  const domainesExpertise = useCollectionWhenReady('domainesExpertise')
  const domaine = nomsDesDomaines(domainesExpertise ?? [], entreprise?.domaines).join(', ')
  const nouvelles = useCollectionWhenReady('candidatures')?.filter((c) => c.entrepriseId === entreprise?.id && c.statut === 'nouvelle').length ?? 0
  if (!entreprise) return null
  const cle = CLE_STATUT_ENTREPRISE[entreprise.statut]
  const Icone = ICONES_STATUT[cle]
  return (
    <>
      <EnteteMenuPro
        image={entreprise.logo}
        initiales={(entreprise.sigle || entreprise.nom.slice(0, 2)).slice(0, 4).toUpperCase()}
        nom={entreprise.sigle ? `${entreprise.nom} (${entreprise.sigle})` : entreprise.nom}
        detail={[t('compte.roleEntreprise'), domaine, entreprise.ville].filter(Boolean).join(' · ')}
        badge={
          <span className={`inline-flex items-center gap-1 text-xs font-bold ${COULEURS_STATUT[cle]}`}>
            <Icone className="size-3.5" strokeWidth={2.4} aria-hidden />
            {t(`entreprise.${cle}`)}
          </span>
        }
        onNavigate={onNavigate}
        enTete={enTete}
      />
      <NavPro items={entrepriseNav.map((i) => (i.to === ROUTES.entreprise.candidatures() ? { ...i, compteur: nouvelles } : i))} onNavigate={onNavigate} />
    </>
  )
}

/**
 * Le cadre de l'espace entreprise (univers Emploi) : celui de tous les espaces
 * de gestion (`CadrePro`), avec le menu de l'entreprise. Un compte = un espace :
 * seul un compte entreprise entre ici ; un visiteur va à la connexion.
 */
export function EntrepriseLayout() {
  const { t } = useTranslation('layout')
  const { account, pret, compteId } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const attente = Boolean(compteId) && !pret
  const vers = attente ? null : !account ? ROUTES.signInVers(pathname + searchStr) : account.role !== 'entreprise' || !account.entrepriseId ? account.home : null
  // Une seule navigation par adresse (le composant <Navigate> la relancerait à chaque rendu).
  useEffect(() => {
    if (vers) void navigate({ href: vers, replace: true })
  }, [vers, navigate])
  if (attente || vers) return <PageSpinner />
  return <CadrePro Menu={MenuEntreprise} libelleMenu={t('entreprise.menuMobile')} rubrique={t(rubriqueOuverte(entrepriseNav, pathname).labelKey)} />
}
