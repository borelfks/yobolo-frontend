import { Navigate } from '@tanstack/react-router'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { ConsultationsClient } from '@/modules/consultation/consultants/components/mes/ConsultationsClient'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'

function AvecChargement() {
  return (
    <ChargementDonnees
      fallback={
        <SkeletonZone>
          <SkeletonList rows={3} />
        </SkeletonZone>
      }
    >
      <ConsultationsClient />
    </ChargementDonnees>
  )
}

/** « Mes consultations » d'une personne ou d'un consultant (menu « Mon compte ») : rendez-vous, demandes, paiements. */
export function MesConsultations() {
  const { account } = useSession()
  // Une école ou une entreprise suit ses consultations dans son espace : elle y est menée.
  if (account && (account.ecoleId || account.role === 'entreprise')) return <Navigate to={mesConsultationsDe(account)} replace />
  return (
    <CadreMonCompte page="consultations">
      <AvecChargement />
    </CadreMonCompte>
  )
}

/** « Consultations » d'une école ou d'une entreprise, rubrique de son espace (avec le menu de l'espace). */
export function ConsultationsEspace() {
  return <AvecChargement />
}
