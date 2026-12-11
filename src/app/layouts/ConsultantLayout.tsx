import { useEffect, type ReactNode } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, Clock, OctagonX } from 'lucide-react'
import { useCollectionWhenReady } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { PageSpinner } from '@/shared/blocs/Chargement'
import { CLE_STATUT_CONSULTANT, statutConsultant } from '@/shared/utils/consultation'
import { ROUTES } from '@/shared/utils/routes'
import { CadrePro } from './CadrePro'
import { EnteteMenuPro, NavPro } from './MenuPro'
import { consultantNav, rubriqueOuverte } from './navConfig'

const ICONES_STATUT = { enAttente: Clock, valide: BadgeCheck, refuse: OctagonX } as const
const COULEURS_STATUT = { enAttente: 'text-warning-strong', valide: 'text-success', refuse: 'text-destructive-hover' } as const

/** Le menu de l'espace du consultant : sa photo, son nom, son titre et sa ville, sa vérification par YIBOLO, puis ses rubriques. */
function MenuConsultant({ onNavigate, enTete }: { onNavigate?: () => void; enTete?: ReactNode }) {
  const { t } = useTranslation()
  const { account } = useSession()
  const moi = useCollectionWhenReady('experts')?.find((e) => e.id === account?.consultantId)
  // Les demandes de consultation à traiter, en pastille rouge sur « Demandes de prestations ».
  // Les demandes à traiter : demandes de consultation envoyées et devis comparatifs à envoyer.
  const demandes = useCollectionWhenReady('demandesConsultation')?.filter((d) => d.expertId === moi?.id && d.statut === 'envoyee').length ?? 0
  const devis = useCollectionWhenReady('devisConsultant')?.filter((d) => d.expertId === moi?.id && d.statut === 'aEnvoyer').length ?? 0
  const aTraiter = demandes + devis
  if (!moi) return null
  const cle = CLE_STATUT_CONSULTANT[statutConsultant(moi)]
  const Icone = ICONES_STATUT[cle]
  return (
    <>
      <EnteteMenuPro
        image={moi.photo || undefined}
        initiales={moi.nom
          .split(/\s+/)
          .slice(0, 2)
          .map((m) => m[0] ?? '')
          .join('')
          .toUpperCase()}
        nom={moi.nom}
        detail={[moi.titre, moi.ville].filter(Boolean).join(' · ')}
        badge={
          <span className={`inline-flex items-center gap-1 text-xs font-bold ${COULEURS_STATUT[cle]}`}>
            <Icone className="size-3.5" strokeWidth={2.4} aria-hidden />
            {t(`consultation.statuts.${cle}`)}
          </span>
        }
        onNavigate={onNavigate}
        enTete={enTete}
      />
      <NavPro items={consultantNav.map((i) => (i.to === ROUTES.espaceConsultant.demandes ? { ...i, compteur: aTraiter } : i))} onNavigate={onNavigate} />
    </>
  )
}

/**
 * Le cadre de l'espace du consultant (univers Consultation) : celui de tous
 * les espaces de gestion (`CadrePro`), avec son menu. Un compte = un espace :
 * seul un compte consultant entre ici ; un visiteur va à la connexion.
 */
export function ConsultantLayout() {
  const { t } = useTranslation('layout')
  const { account, pret, compteId } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const attente = Boolean(compteId) && !pret
  const vers = attente ? null : !account ? ROUTES.signInVers(pathname + searchStr) : account.role !== 'consultant' || !account.consultantId ? account.home : null
  // Une seule navigation par adresse (le composant <Navigate> la relancerait à chaque rendu).
  useEffect(() => {
    if (vers) void navigate({ href: vers, replace: true })
  }, [vers, navigate])
  if (attente || vers) return <PageSpinner />
  return <CadrePro Menu={MenuConsultant} libelleMenu={t('consultant.menuMobile')} rubrique={t(rubriqueOuverte(consultantNav, pathname).labelKey)} />
}
