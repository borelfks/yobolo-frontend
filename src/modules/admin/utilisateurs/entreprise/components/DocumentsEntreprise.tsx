import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { useCollection } from '@/data'
import { BadgeEntreprise } from '@/shared/blocs/BadgesEmploi'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import type { Entreprise } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { tailleFichier, telecharger } from '@/shared/utils/fichiers'

/**
 * Entreprise › Documents (planche « AdminEntrepriseDocuments ») : le registre
 * du commerce et le NIU envoyés à l'inscription, à ouvrir avant de décider,
 * puis la décision de l'équipe (validée, en attente, refusée).
 */
export function DocumentsEntreprise({ e }: { e: Entreprise }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.documents' })
  const fichiers = useCollection('fichiers')
  const piece = (titre: string, detail: string, fichierId?: string) => {
    const f = fichiers.find((x) => x.id === fichierId)
    return (
      <Rangee
        debut={<Pastille icone={FileText} ton="bleu" carree />}
        titre={titre}
        detail={[detail, f && `${f.nom} · ${tailleFichier(f.taille)}`].filter(Boolean).join(' · ')}
        fin={
          f ? (
            <Button variant="outline" size="sm" onClick={() => telecharger(f.dataUrl, f.nom)}>
              {t('voir')}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">{t('sansDocument')}</span>
          )
        }
      />
    )
  }
  return (
    <>
      <CarteSection titre={t('titre')}>
        <p className="text-sm text-muted-foreground">{t('aide')}</p>
        <div>
          {piece(t('rccm'), t('rccmDetail', { numero: e.rccm, date: formaterDate(e.dateRccm, 'moyenne') }), e.rccmFichierId)}
          {piece(t('niu'), e.niu, e.niuFichierId)}
        </div>
      </CarteSection>
      <CarteSection titre={t('validation')}>
        <p className="text-sm text-muted-foreground">{t('validationAide')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <BadgeEntreprise statut={e.statut} />
          {e.decideeLe && <span className="text-meta text-muted-foreground">{t('decidee', { date: formaterDate(e.decideeLe, 'moyenne'), par: e.decideePar ?? '—' })}</span>}
        </div>
        <p className="text-sm">{e.statut === 'Validée' ? t('peutPublier') : t('nePeutPas')}</p>
        {e.statut === 'Refusée' && e.motifRefus && <p className="text-sm text-muted-foreground">{t('motif', { motif: e.motifRefus })}</p>}
      </CarteSection>
    </>
  )
}
