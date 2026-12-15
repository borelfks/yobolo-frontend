import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import type { Entretien, StatutEntreprise } from '@/shared/types'
import { TON_ETAT_CANDIDATURE, type EtatCandidature } from '@/shared/utils/entretiens'
import { CLE_STATUT_ENTREPRISE, TON_ENTREPRISE, TON_ETAT_OFFRE, type EtatOffre } from '@/shared/utils/emploi'

/*
 * Les statuts de l'univers Emploi, dans un badge de leur couleur : servent à
 * l'espace entreprise et à l'administration.
 */

/** L'état d'une offre (« En ligne », « Se termine bientôt », « Fermée »). */
export function BadgeEtatOffre({ etat }: { etat: EtatOffre }) {
  const { t } = useTranslation()
  return <Badge variant={TON_ETAT_OFFRE[etat]}>{t(`emploi.etats.${etat}`)}</Badge>
}

/**
 * L'état d'une candidature, le même partout (« Nouvelle », « Entretien
 * proposé », « Entretien programmé », « Entretien passé », « En attente »,
 * « Acceptée », « Refusée ») ; `candidat` : « Envoyée » au lieu de « Nouvelle ».
 */
export function BadgeCandidature({ etat, candidat = false }: { etat: EtatCandidature; candidat?: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge variant={TON_ETAT_CANDIDATURE[etat]} className="h-auto min-h-6 max-w-full whitespace-normal">
      {t(`emploi.etatsCandidature.${candidat && etat === 'nouvelle' ? 'envoyee' : etat}`)}
    </Badge>
  )
}

/** La validation d'une entreprise par YIBOLO (« En attente de validation », « Validée », « Refusée »). */
export function BadgeEntreprise({ statut }: { statut: StatutEntreprise }) {
  const { t } = useTranslation()
  return <Badge variant={TON_ENTREPRISE[statut]}>{t(`emploi.statuts.${CLE_STATUT_ENTREPRISE[statut]}`)}</Badge>
}

/** L'état d'un entretien (« En attente de confirmation », « Confirmé », « Terminé », « Annulé », « Décliné par le candidat »). */
export function BadgeEntretien({ e }: { e: Pick<Entretien, 'statut' | 'annulePar'> }) {
  const { t } = useTranslation()
  const cle = e.statut === 'annule' && e.annulePar === 'candidat' ? 'decline' : e.statut
  const ton = { propose: 'amber', confirme: 'green', termine: 'gray', annule: 'red', decline: 'red' } as const
  return <Badge variant={ton[cle]}>{t(`emploi.entretiens.statuts.${cle}`)}</Badge>
}

/** « ✓ Profil vérifié » : le profil professionnel du candidat est validé par YIBOLO (`long` : « … par YIBOLO »). */
export function BadgeVerifie({ long = false }: { long?: boolean }) {
  const { t } = useTranslation()
  return <Badge variant="green">✓ {long ? t('emploi.verifieLong') : t('emploi.verifie')}</Badge>
}
