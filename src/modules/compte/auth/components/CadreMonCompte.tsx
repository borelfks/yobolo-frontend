import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { Bell, FileText, GraduationCap, Handshake, Heart, IdCard, LayoutDashboard, Megaphone, SlidersVertical, UserRound, type LucideIcon } from 'lucide-react'
import { useNotificationsCompte } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CadreCompte } from '@/shared/blocs/CadreCompte'
import { ROUTES } from '@/shared/utils/routes'

/** Les pages du menu « Mon compte » d'une personne, dans l'ordre du canevas. */
export type PageMonCompte = 'tableau' | 'profil' | 'profilPro' | 'publications' | 'consultations' | 'formations' | 'candidatures' | 'favoris' | 'notifications' | 'parametres'

/**
 * Le cadre « Mon compte » d'une personne physique (Tableau de bord, puis
 * canevas : Mon profil, Profil professionnel, Mes consultations, Mes
 * formations, Mes candidatures, Mes favoris, Notifications, Paramètres) : le bloc `CadreCompte`, rempli avec le compte connecté, son
 * menu (le nombre de notifications non lues sur « Notifications ») et
 * « Se déconnecter ». Un seul cadre pour toutes ces pages.
 */
export function CadreMonCompte({ page, children }: { page: PageMonCompte; children: ReactNode }) {
  const { t } = useTranslation('auth', { keyPrefix: 'compte' })
  const { account, personne, espaces, signOut } = useSession()
  const navigate = useNavigate()
  const nonLues = useNotificationsCompte(account?.id).filter((n) => !n.lu).length
  if (!account) return null
  const liens: { cle: PageMonCompte; vers: string; icone: LucideIcon; end?: boolean }[] = [
    { cle: 'tableau', vers: ROUTES.monCompte, icone: LayoutDashboard, end: true },
    { cle: 'profil', vers: ROUTES.profil, icone: UserRound, end: true },
    { cle: 'profilPro', vers: ROUTES.profilPro(), icone: IdCard },
    { cle: 'publications', vers: ROUTES.mesPublications, icone: Megaphone },
    { cle: 'consultations', vers: ROUTES.mesConsultations, icone: Handshake },
    { cle: 'formations', vers: ROUTES.mesFormations, icone: GraduationCap },
    { cle: 'candidatures', vers: ROUTES.candidatures, icone: FileText },
    { cle: 'favoris', vers: ROUTES.favorites, icone: Heart },
    { cle: 'notifications', vers: ROUTES.notifications, icone: Bell },
    { cle: 'parametres', vers: ROUTES.parametres(), icone: SlidersVertical },
  ]
  // Dans l'espace consultant : ses publications et ses notifications ; le reste (consultations comme client,
  // candidatures, favoris) se fait dans l'espace personnel (décision du 2026-12-14).
  const consultant = account.role === 'consultant'
  // Une personne qui a un espace consultant gère ses publications ici, comme avant (décision du 2026-12-15).
  const aUnConsultant = espaces.some((e) => e.role === 'consultant' && e.proprietaireId === personne?.id)
  // Un consultant : son titre professionnel (comme sur l'accueil)
  const role = consultant ? account.titre || t('roleConsultant') : t('role')
  return (
    <CadreCompte
      compte={{ nom: account.name, photo: account.avatar || undefined, civilite: account.civilite, role: account.ville ? `${role} · ${account.ville}` : role }}
      titreMenu={t('menu')}
      liens={(consultant ? liens.filter((l) => l.cle === 'publications' || l.cle === 'notifications') : liens.filter((l) => l.cle !== 'publications' || aUnConsultant)).map((l) => ({ ...l, libelle: t(l.cle), actif: l.cle === page, badge: l.cle === 'notifications' ? nonLues : undefined }))}
      sortie={{
        libelle: t('deconnexion'),
        onClick: () => {
          signOut()
          void navigate({ href: ROUTES.signIn })
        },
      }}
    >
      {children}
    </CadreCompte>
  )
}
