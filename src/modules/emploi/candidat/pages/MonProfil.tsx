import { Navigate, useParams } from '@tanstack/react-router'
import { useProfilPro } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ApercuProfil } from '@/modules/emploi/candidat/components/profil/ApercuProfil'
import { ConfidentialiteProfil } from '@/modules/emploi/candidat/components/profil/ConfidentialiteProfil'
import { JustificatifsProfil } from '@/modules/emploi/candidat/components/profil/JustificatifsProfil'
import { ModifierProfil } from '@/modules/emploi/candidat/components/profil/ModifierProfil'
import { ProfilPublic } from '@/modules/emploi/candidat/components/profil/ProfilPublic'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonCard, SkeletonPageHeader, SkeletonZone } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'

const VUES = ['', 'modifier', 'justificatifs', 'public', 'confidentialite'] as const
type Vue = (typeof VUES)[number]

/**
 * « Mon profil » d'une personne (document du client, écrans 2 à 2.4,
 * 2026-12-28 : « profil et profil pro doivent être mélangés, dans profil ») :
 * l'aperçu, « Modifier mon profil », « Justificatifs et vérification »,
 * « Profil professionnel public » et « Confidentialité et visibilité ». La vue
 * est dans l'adresse ; une vue inconnue ramène à l'aperçu.
 */
export function MonProfil() {
  const { account } = useSession()
  const { tab = '' } = useParams({ strict: false })
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  if (account.role !== 'utilisateur') return <Navigate to={account.home} replace />
  if (!(VUES as readonly string[]).includes(tab)) return <Navigate to={ROUTES.profil} replace />
  return (
    <CadreMonCompte page="profil">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonPageHeader />
            <SkeletonCard className="h-[560px]" />
          </SkeletonZone>
        }
      >
        <VueDuProfil vue={tab as Vue} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function VueDuProfil({ vue }: { vue: Vue }) {
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  if (!account) return null
  // La clé : le formulaire repart de ce qui est enregistré quand le profil change ailleurs.
  if (vue === 'modifier') return <ModifierProfil key={`${account.id}:${profil?.le ?? ''}`} compte={account} profil={profil} />
  if (vue === 'justificatifs') return <JustificatifsProfil key={profil?.le ?? ''} compte={account} profil={profil} />
  if (vue === 'public') return <ProfilPublic compte={account} profil={profil} />
  if (vue === 'confidentialite') return <ConfidentialiteProfil compte={account} profil={profil} />
  return <ApercuProfil compte={account} profil={profil} />
}
