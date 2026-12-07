import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { useCollection } from '@/data'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { formaterDate } from '@/shared/utils/dates'
import { tailleFichier, telecharger } from '@/shared/utils/fichiers'

/** Une pièce envoyée à l'inscription (RCCM, NIU, CV, diplôme…) : son nom, son détail et « Voir » pour l'ouvrir. */
export function RangeePiece({ titre, detail, fichierId }: { titre: string; detail?: string; fichierId?: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.documents' })
  const f = useCollection('fichiers').find((x) => x.id === fichierId)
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

/** La décision de l'équipe sur une inscription vérifiée (entreprise, consultant) : son badge, sa date, son effet, le motif d'un refus. */
export function CarteDecision({ badge, decideeLe, decideePar, effet, motif }: { badge: ReactNode; decideeLe?: string; decideePar?: string; effet: string; motif?: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.documents' })
  return (
    <CarteSection titre={t('validation')}>
      <p className="text-sm text-muted-foreground">{t('validationAide')}</p>
      <div className="flex flex-wrap items-center gap-2">
        {badge}
        {decideeLe && <span className="text-meta text-muted-foreground">{t('decidee', { date: formaterDate(decideeLe, 'moyenne'), par: decideePar ?? '—' })}</span>}
      </div>
      <p className="text-sm">{effet}</p>
      {motif && <p className="text-sm text-muted-foreground">{t('motif', { motif })}</p>}
    </CarteSection>
  )
}
