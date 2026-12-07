import { useTranslation } from 'react-i18next'
import { BadgeConsultant } from '@/shared/blocs/BadgesConsultation'
import { CarteSection } from '@/shared/blocs/Cartes'
import type { Expert } from '@/shared/types'
import { statutConsultant } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { CarteDecision, RangeePiece } from '@/modules/admin/utilisateurs/components/Pieces'

/**
 * Consultant › Documents : les justificatifs envoyés à l'inscription (pièce
 * d'identité ou registre du commerce, CV, diplômes / certifications, NIU), à
 * ouvrir avant de décider, puis la décision de l'équipe. Vus seulement par YIBOLO.
 */
export function DocumentsConsultant({ x }: { x: Expert }) {
  const { t } = useTranslation('admin-utilisateurs')
  const statut = statutConsultant(x)
  return (
    <>
      <CarteSection titre={t('entreprise.documents.titre')}>
        <p className="text-sm text-muted-foreground">{t('consultant.documents.aide')}</p>
        <div>
          {x.genre === 'cabinet' ? (
            <RangeePiece titre={t('entreprise.documents.rccm')} detail={x.rccm && x.dateRccm ? t('entreprise.documents.rccmDetail', { numero: x.rccm, date: formaterDate(x.dateRccm, 'moyenne') }) : undefined} fichierId={x.rccmFichierId} />
          ) : (
            <RangeePiece titre={t('consultant.documents.identite')} fichierId={x.identiteFichierId} />
          )}
          <RangeePiece titre={t('consultant.documents.cv')} fichierId={x.cvFichierId} />
          {(x.diplomes ?? []).map((d, i) => (
            <RangeePiece key={i} titre={d.intitule} detail={t('consultant.documents.diplomeDetail', { organisme: d.organisme, annee: d.annee })} fichierId={d.fichierId} />
          ))}
          <RangeePiece titre={t('entreprise.documents.niu')} detail={x.niu} fichierId={x.niuFichierId} />
        </div>
      </CarteSection>
      <CarteDecision
        badge={<BadgeConsultant statut={statut} />}
        decideeLe={x.decideeLe}
        decideePar={x.decideePar}
        effet={statut === 'Validé' ? t('consultant.documents.visible') : t('consultant.documents.cache')}
        motif={statut === 'Refusé' ? x.motifRefus : undefined}
      />
    </>
  )
}
