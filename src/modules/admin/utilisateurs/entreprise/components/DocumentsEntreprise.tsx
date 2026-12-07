import { useTranslation } from 'react-i18next'
import { BadgeEntreprise } from '@/shared/blocs/BadgesEmploi'
import { CarteSection } from '@/shared/blocs/Cartes'
import type { Entreprise } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { CarteDecision, RangeePiece } from '@/modules/admin/utilisateurs/components/Pieces'

/**
 * Entreprise › Documents (planche « AdminEntrepriseDocuments ») : le registre
 * du commerce et le NIU envoyés à l'inscription, à ouvrir avant de décider,
 * puis la décision de l'équipe (validée, en attente, refusée).
 */
export function DocumentsEntreprise({ e }: { e: Entreprise }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.documents' })
  return (
    <>
      <CarteSection titre={t('titre')}>
        <p className="text-sm text-muted-foreground">{t('aide')}</p>
        <div>
          <RangeePiece titre={t('rccm')} detail={t('rccmDetail', { numero: e.rccm, date: formaterDate(e.dateRccm, 'moyenne') })} fichierId={e.rccmFichierId} />
          <RangeePiece titre={t('niu')} detail={e.niu} fichierId={e.niuFichierId} />
        </div>
      </CarteSection>
      <CarteDecision badge={<BadgeEntreprise statut={e.statut} />} decideeLe={e.decideeLe} decideePar={e.decideePar} effet={e.statut === 'Validée' ? t('peutPublier') : t('nePeutPas')} motif={e.statut === 'Refusée' ? e.motifRefus : undefined} />
    </>
  )
}
