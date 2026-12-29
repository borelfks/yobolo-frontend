import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { Award, FileText, GraduationCap, Heart, IdCard, LayoutDashboard, Megaphone, SlidersVertical, UserRound, Video, type LucideIcon } from 'lucide-react'
import { useNotificationsCompte } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CadreCompte } from '@/shared/blocs/CadreCompte'
import { ROUTES } from '@/shared/utils/routes'

/** Les pages du menu « Mon compte » d'une personne, dans l'ordre du canevas. */
export type PageMonCompte = 'tableau' | 'profil' | 'profilPro' | 'publications' | 'consultations' | 'formations' | 'competences' | 'candidatures' | 'bureau' | 'favoris' | 'parametres'

/**
 * Le cadre « Mon compte » d'une personne physique (Tableau de bord, puis
 * canevas : Mon profil, Profil professionnel (le dossier du candidat depuis le 2026-12-28), Mes consultations, Mes
 * formations, Mes candidatures, Mes favoris, Paramètres (les notifications y sont, 2026-12-28)) : le bloc `CadreCompte`, rempli avec le compte connecté, son
 * menu (le nombre de notifications non lues sur « Paramètres ») et
 * « Se déconnecter ». Un seul cadre pour toutes ces pages.
 */
export function CadreMonCompte({ page, children }: { page: PageMonCompte; children: ReactNode }) {
  const { t } = useTranslation('auth', { keyPrefix: 'compte' })
  const { account, signOut } = useSession()
  const navigate = useNavigate()
  const nonLues = useNotificationsCompte(account?.id).filter((n) => !n.lu).length
  if (!account) return null
  const liens: { cle: PageMonCompte; vers: string; icone: LucideIcon; end?: boolean }[] = [
    { cle: 'tableau', vers: ROUTES.monCompte, icone: LayoutDashboard, end: true },
    { cle: 'profil', vers: ROUTES.profil, icone: UserRound, end: true },
    // « Profil professionnel » : le dossier du candidat avant l'envoi, l'aperçu du profil ensuite (2026-12-28).
    { cle: 'profilPro', vers: ROUTES.profilPro(), icone: IdCard },
    { cle: 'publications', vers: ROUTES.mesPublications, icone: Megaphone },
    // « Mes consultations » masqué à la demande (2026-12-29) : la page reste, sans lien dans le menu.
    // { cle: 'consultations', vers: ROUTES.mesConsultations, icone: Handshake },
    { cle: 'formations', vers: ROUTES.mesFormations, icone: GraduationCap },
    // « Mes compétences » après « Mes formations », « Mon bureau privé » après « Mes candidatures » (2026-12-29).
    { cle: 'competences', vers: ROUTES.mesCompetences, icone: Award },
    { cle: 'candidatures', vers: ROUTES.candidatures, icone: FileText },
    { cle: 'bureau', vers: ROUTES.bureauPrive, icone: Video },
    { cle: 'favoris', vers: ROUTES.favorites, icone: Heart },
    { cle: 'parametres', vers: ROUTES.parametres(), icone: SlidersVertical },
  ]
  // Un consultant : ses publications (son espace fait le reste, notifications comprises).
  const consultant = account.role === 'consultant'
  // Un consultant : son titre professionnel (comme sur l'accueil)
  const role = consultant ? account.titre || t('roleConsultant') : t('role')
  return (
    <CadreCompte
      compte={{ nom: account.name, photo: account.avatar || undefined, civilite: account.civilite, role: account.ville ? `${role} · ${account.ville}` : role }}
      titreMenu={t('menu')}
      liens={(consultant ? liens.filter((l) => l.cle === 'publications') : liens.filter((l) => l.cle !== 'publications')).map((l) => ({ ...l, libelle: t(l.cle), actif: l.cle === page, badge: l.cle === 'parametres' ? nonLues : undefined }))}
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
