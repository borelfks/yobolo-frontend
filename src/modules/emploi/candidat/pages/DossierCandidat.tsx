import { Navigate, useParams } from '@tanstack/react-router'
import { useProfilPro } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { piecesObligatoiresJointes, profilDossierComplet } from '@/modules/emploi/candidat/candidatProfil'
import { DossierSoumis } from '@/modules/emploi/candidat/components/dossier/DossierSoumis'
import { JustificatifsDossier } from '@/modules/emploi/candidat/components/dossier/JustificatifsDossier'
import { ProfilDossier } from '@/modules/emploi/candidat/components/dossier/ProfilDossier'
import { VerificationDossier } from '@/modules/emploi/candidat/components/dossier/VerificationDossier'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonList, SkeletonPageHeader, SkeletonZone } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['', 'justificatifs', 'verification', 'soumis'] as const
type Etape = (typeof ETAPES)[number]

/**
 * Le profil professionnel d'une personne : depuis le 2026-12-28, le dossier du
 * candidat (images du client), qui remplace l'ancienne page en deux onglets ;
 * ouvert depuis « Préparer mon profil » et « Mon profil » (rubrique allumée) : 1. « Créer mon profil candidat », 2. « Ajouter mes justificatifs »,
 * 3. « Vérifier et soumettre mon dossier », puis « Dossier soumis à
 * vérification ». L'étape est dans l'adresse ; une étape dont la précédente
 * n'est pas remplie ramène à celle-ci.
 */
export function DossierCandidat() {
  const { tab = '' } = useParams({ strict: false })
  if (!(ETAPES as readonly string[]).includes(tab)) return <Navigate to={ROUTES.profilPro()} replace />
  return (
    <CadreMonCompte page="profil">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonPageHeader />
            <SkeletonList rows={4} />
          </SkeletonZone>
        }
      >
        <EtapeDuDossier etape={tab as Etape} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function EtapeDuDossier({ etape }: { etape: Etape }) {
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  if (!account) return null
  if (etape === '') return <ProfilDossier compte={account} profil={profil} />
  // Un dossier déjà envoyé à YIBOLO se suit ; pas encore envoyé : la vérification.
  if (etape === 'soumis') return profil?.statut ? <DossierSoumis compte={account} profil={profil} /> : <Navigate to={ROUTES.profilPro('verification')} replace />
  if (!profil || !profilDossierComplet(profil)) return <Navigate to={ROUTES.profilPro()} replace />
  if (etape === 'justificatifs') return <JustificatifsDossier compteId={account.id} profil={profil} />
  return piecesObligatoiresJointes(profil) ? <VerificationDossier compte={account} profil={profil} /> : <Navigate to={ROUTES.profilPro('justificatifs')} replace />
}

