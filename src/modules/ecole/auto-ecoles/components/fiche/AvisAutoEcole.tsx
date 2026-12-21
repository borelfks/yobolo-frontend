import { useTranslation } from 'react-i18next'
import { useAvisAutoEcole, useRepartitionAutoEcole } from '@/data/hooks'
import type { AutoEcole } from '@/shared/types'
import { OngletAvis } from '@/modules/ecole/etablissements/components/fiche/AvisEtablissement'

/**
 * Onglet « Avis » de la fiche d'une auto-école : le même que celui d'un
 * établissement (demande du 2026-12-21 : « pour avis, copie les
 * établissements ») : résumé des notes, tri, pastilles des profils, avis et
 * « Voir plus d’avis » ; Utile, Signaler ; l'auto-école connectée répond.
 */
export function AvisAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const avis = useAvisAutoEcole(a.id)
  const repartition = useRepartitionAutoEcole(a.id)
  return <OngletAvis genre="auto-ecole" id={a.id} nom={a.nom} sigle={a.sigle || a.nom} note={a.note} avis={avis} repartition={repartition} invitation={t('profile.reviews.invitation')} reponseDe={t('profile.reviews.replyFrom')} />
}
