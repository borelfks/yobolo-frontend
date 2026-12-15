import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { statutConsultant } from '@/shared/utils/consultation'

/**
 * La fiche du consultant connecté (même en attente), et s'il peut publier (vérifié par YIBOLO).
 * Dans l'espace consultant : sa fiche. Dans l'espace personnel : celle de son espace consultant
 * s'il en a un, pour publier depuis le fil comme avant (décision du 2026-12-15 : la carte
 * « Que voulez-vous partager ? » reste en haut de l'accueil).
 */
export function useMaFiche() {
  const { account, personne, espaces } = useSession()
  const experts = useCollection('experts')
  const consultantId =
    account?.role === 'consultant' ? account.consultantId : account?.role === 'utilisateur' ? espaces.find((e) => e.role === 'consultant' && e.proprietaireId === personne?.id)?.consultantId : undefined
  const fiche = consultantId ? experts.find((e) => e.id === consultantId) : undefined
  return { fiche, peutPublier: !!fiche && statutConsultant(fiche) === 'Validé' }
}
